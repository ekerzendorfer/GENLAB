"""Offline contract checks. All generated coordinates below are synthetic TEST DATA.

No fixture from this file is an experimental structure or an AI prediction.
No GPU, network call, or Colab execution is performed by these tests.
"""
import ast
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest import mock
import subprocess

ROOT = Path(__file__).resolve().parents[2]
NOTEBOOK = ROOT / "notebooks/GPL_ColabFold_V0_1_3.ipynb"
nb = json.loads(NOTEBOOK.read_text(encoding="utf-8"))
source = "".join(nb["cells"][1]["source"])
pure_source = source.split("# GPL_PURE_BEGIN\n", 1)[1].split("# GPL_PURE_END", 1)[0]
ns = {}
exec(compile(pure_source, str(NOTEBOOK) + "#pure", "exec"), ns)


def fixture_pdb(residues=("ASN", "LEU", "TYR"), chain="A", scores=None):
    """Synthetic CA coordinates solely for sequence/export validation."""
    if scores is None:
        scores = [80.0] * len(residues)
    return "MODEL        1\n" + "\n".join(
        f"ATOM  {i:5d}  CA  {residue:3s} {chain}{i:4d}    "
        f"{i * 3.8:8.3f}{1.0:8.3f}{0.0:8.3f}{1.0:6.2f}{score:6.2f}           C"
        for i, (residue, score) in enumerate(zip(residues, scores), 1)
    ) + "\nENDMDL\nEND\n"


class NotebookTests(unittest.TestCase):
    def test_missing_gpu_tool_clears_readiness_and_stops_before_installation(self):
        install = "".join(nb["cells"][2]["source"])
        session = {"COLABFOLD_REVISION": ns["COLABFOLD_REVISION"],
                   "GPL_READY_REVISION": ns["COLABFOLD_REVISION"], "gpu_name": "OLD TEST GPU"}
        with mock.patch("subprocess.run", side_effect=FileNotFoundError("SYNTHETIC TEST: nvidia-smi absent")) as run:
            with self.assertRaises(RuntimeError) as caught:
                exec(compile(install, "notebook#install", "exec"), session)
        self.assertIsNone(session["GPL_READY_REVISION"])
        self.assertIsNone(session["gpu_name"])
        self.assertEqual(run.call_count, 1)
        self.assertEqual(run.call_args.args[0][0], "nvidia-smi")
        self.assertIn("T4 GPU", str(caught.exception))
        self.assertIn("Zelle 1 und Zelle 2", str(caught.exception))
        self.assertTrue(caught.exception.__suppress_context__)
        with self.assertRaisesRegex(RuntimeError, "Schritt 2 erfolgreich"):
            exec(compile("".join(nb["cells"][3]["source"]), "notebook#predict", "exec"), session)

    def test_failed_or_empty_gpu_probe_cannot_reuse_previous_readiness(self):
        install = "".join(nb["cells"][2]["source"])
        for outcome in (subprocess.TimeoutExpired("nvidia-smi", 15),
                        subprocess.CalledProcessError(1, "nvidia-smi"),
                        subprocess.CompletedProcess(["nvidia-smi"], 0, stdout="\n", stderr="")):
            with self.subTest(outcome=type(outcome).__name__):
                session = {"COLABFOLD_REVISION": ns["COLABFOLD_REVISION"],
                           "GPL_READY_REVISION": ns["COLABFOLD_REVISION"]}
                with mock.patch("subprocess.run") as run:
                    if isinstance(outcome, Exception):
                        run.side_effect = outcome
                    else:
                        run.return_value = outcome
                    with self.assertRaisesRegex(RuntimeError, "GPU konnte nicht bestätigt"):
                        exec(compile(install, "notebook#install", "exec"), session)
                    self.assertEqual(run.call_count, 1)
                self.assertIsNone(session["GPL_READY_REVISION"])

    def test_notebook_is_self_contained_valid_python_without_outputs(self):
        self.assertEqual(nb["nbformat"], 4)
        self.assertEqual(sum(c["cell_type"] == "code" for c in nb["cells"]), 4)
        for cell in nb["cells"]:
            if cell["cell_type"] == "code":
                ast.parse("".join(cell["source"]))
                self.assertEqual(cell["outputs"], [])
                self.assertIsNone(cell["execution_count"])
        self.assertEqual(pure_source, (ROOT / "notebooks/src/core.py").read_text(encoding="utf-8"))
        spec = importlib.util.spec_from_file_location("builder", ROOT / "notebooks/build_notebook.py")
        builder = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(builder)
        self.assertEqual(nb, builder.build())

    def test_fasta_and_plain_are_equivalent_without_losing_header(self):
        self.assertEqual(ns["parse_protein_input"](" nly i\nqwl ")["sequence"], "NLYIQWL")
        parsed = ns["parse_protein_input"](">TC5b source=PDB:1L2Y\nnlyiqwlkdggp\nssgrppps\n")
        self.assertEqual(parsed["sequence"], ns["TC5B_A"])
        self.assertEqual(parsed["header"], "TC5b source=PDB:1L2Y")
        self.assertEqual(parsed["inputFormat"], "protein-fasta")
        differences = [(i, a, b) for i, (a, b) in enumerate(zip(ns["TC5B_A"], ns["TC5B_B"]), 1) if a != b]
        self.assertEqual(differences, [(6, "W", "G")])

    def test_invalid_inputs_are_not_repaired(self):
        for text in ("", ">\nNLY", ">first\nNLY\n>second\nNLY", "NLY*", "NLY:W", "NL-X",
                     "NLY1", "NLYß", "NLYU", "NLYB", "NLYZ", "NLYO", "A" * 501):
            with self.subTest(text=text[:30]):
                with self.assertRaises(ValueError):
                    ns["parse_protein_input"](text)

    def test_single_file_upload_in_both_widget_versions(self):
        content = ">Form A ä\r\nNLY I\r\n".encode("utf-8-sig")
        for upload in ({"form-a.fasta": {"content": content}}, ({"content": memoryview(content)},)):
            text = ns["read_sequence_upload"](upload)
            parsed = ns["parse_protein_input"](text)
            self.assertEqual((parsed["header"], parsed["sequence"]), ("Form A ä", "NLYI"))
        for bad in ((), ({"content": b""},), ({"content": b"\xff"},),
                    ({"content": b">A\nNLY\n>B\nQQ"},), ({"content": b"A" * 65537},)):
            with self.assertRaises(ValueError):
                ns["read_sequence_upload"](bad)
        self.assertEqual(ns["initial_input"](""), ("", ""))

    def test_pdb_sequence_and_confidence(self):
        sequence, values = ns["pdb_chain_sequence"](fixture_pdb())
        self.assertEqual(sequence, "NLY")
        self.assertEqual(values, [80.0] * 3)
        with self.assertRaises(ValueError):
            ns["pdb_chain_sequence"](fixture_pdb() + fixture_pdb())
        with self.assertRaises(ValueError):
            ns["pdb_chain_sequence"](fixture_pdb(residues=("UNK",)))
        with self.assertRaises(ValueError):
            ns["pdb_chain_sequence"](fixture_pdb(scores=[80.0, 120.0, 80.0]))
        with self.assertRaises(ValueError):
            ns["pdb_chain_sequence"](fixture_pdb().replace("TYR A", "TYR B"))
        with self.assertRaises(ValueError):
            ns["pdb_chain_sequence"](fixture_pdb().replace(" CA  ASN", " CA AASN"))

    def test_export_checks_exact_sequence_and_source(self):
        provenance = {"kind": "colabfold", "software": "ColabFold", "revision": ns["COLABFOLD_REVISION"],
                      "createdAt": "2000-01-01T00:00:00+00:00", "settings": {"syntheticTestOnly": True}}
        scores = {"plddt": [80.0] * 3, "pae": [[0.0] * 3 for _ in range(3)]}
        result = ns["build_gpl_result"]("NLY", "SYNTHETIC TEST ONLY", fixture_pdb(), scores, provenance,
                                         "rank_001_alphafold2_ptm_model_1_seed_000")
        self.assertEqual(result["schema"], "gpl-fold-result")
        self.assertEqual(result["schemaVersion"], 1)
        self.assertEqual(result["model"]["rank"], 1)
        self.assertFalse(result["model"]["relaxed"])
        self.assertEqual(result["confidence"]["plddt"], [80.0] * 3)
        json.dumps(result, allow_nan=False)
        with self.assertRaises(ValueError):
            ns["build_gpl_result"]("NLG", "wrong sequence", fixture_pdb(), scores, provenance, "rank_001_a")
        with self.assertRaises(ValueError):
            ns["build_gpl_result"]("NLY", "missing provenance", fixture_pdb(), scores, {}, "rank_001_a")

    def test_confidence_rejects_mismatches_nan_and_bad_pae(self):
        cases = [{"plddt": [80, 80]}, {"plddt": [80, float("nan"), 80]},
                 {"plddt": [80, True, 80]}, {"plddt": [80, 79, 80]},
                 {"plddt": [80, 80, 80], "pae": [[0]]},
                 {"plddt": [80, 80, 80], "pae": [[-1] * 3 for _ in range(3)]}]
        for case in cases:
            with self.subTest(scores=case):
                with self.assertRaises(ValueError):
                    ns["validate_confidence"](case, 3, [80] * 3)

    def test_rank_selection_uses_returned_rank_and_completion_not_other_files(self):
        tag = "rank_001_alphafold2_ptm_model_3_seed_000"
        with tempfile.TemporaryDirectory() as tmp:
            directory = Path(tmp)
            job = "gpl_test"
            results = {"rank": [[tag]]}
            (directory / "wrong_unrelaxed_rank_001_old.pdb").write_text("SYNTHETIC OLD TEST FILE")
            with self.assertRaises(ValueError):
                ns["select_rank_one"](directory, job, results)
            (directory / (job + ".done.txt")).touch()
            with self.assertRaises(ValueError):
                ns["select_rank_one"](directory, job, results)
            pdb = directory / f"{job}_unrelaxed_{tag}.pdb"
            score_file = directory / f"{job}_scores_{tag}.json"
            pdb.write_text(fixture_pdb())
            score_file.write_text('{"plddt":[80,80,80]}')
            self.assertEqual(ns["select_rank_one"](directory, job, results), (tag, pdb, score_file))
            for bad in ({"rank": []}, {"rank": [[tag], [tag]]}, {"rank": [["../../other"]]}):
                with self.assertRaises(ValueError):
                    ns["select_rank_one"](directory, job, bad)

    def test_compute_contract_is_single_chain_pinned_and_zip_free(self):
        predict = ast.parse("".join(nb["cells"][3]["source"]))
        calls = [node for node in ast.walk(predict) if isinstance(node, ast.Call)
                 and isinstance(node.func, ast.Name) and node.func.id == "run"]
        self.assertEqual(len(calls), 1)
        kwargs = {item.arg: item.value for item in calls[0].keywords}
        self.assertIs(ast.literal_eval(kwargs["is_complex"]), False)
        self.assertIs(ast.literal_eval(kwargs["zip_results"]), False)
        self.assertIs(ast.literal_eval(kwargs["keep_existing_results"]), False)
        self.assertEqual(ast.literal_eval(kwargs["rank_by"]), "plddt")
        self.assertEqual(ast.literal_eval(kwargs["num_models"]), 5)
        self.assertEqual(ast.literal_eval(kwargs["random_seed"]), 0)
        self.assertEqual(ast.literal_eval(kwargs["num_relax"]), 0)
        self.assertRegex(ns["COLABFOLD_REVISION"], r"^[0-9a-f]{40}$")
        install = "".join(nb["cells"][2]["source"])
        self.assertIn("@{COLABFOLD_REVISION}", install)
        self.assertIn("check=True", install)


if __name__ == "__main__":
    unittest.main(verbosity=2)
