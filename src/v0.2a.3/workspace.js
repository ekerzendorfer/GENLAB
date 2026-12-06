    // Keep each real control, canvas and note in the document once.
    const stationLinks = [...document.querySelectorAll('.tc-steps a')];
    const protocol = $('protocolHeading').closest('section');
    const hypothesis = $('noteHypothesis');
    const hypothesisLabel = document.querySelector('label[for="noteHypothesis"]');
    const noteHome = document.createComment('Vermutung im Protokoll');
    hypothesisLabel.before(noteHome);
    const guide = $('tc5bGuide');
    const footer = $('stationFooter');
    const destinations = [$('rnaSection'), $('modelSection'), $('rnaSection'), $('modelSection'), protocol];
    let station = 0;

    function togglePeptide() {
        const panel = $('outputHeading').closest('section');
        const visible = (station === 1 || station === 3) && $('showPeptide'+station).checked;
        panel.classList.toggle('tc-visible', visible);
        if (visible) scheduleDrawing('fit');
    }
    for (const id of ['showPeptide1','showPeptide3']) $(id).addEventListener('change',togglePeptide);

    function showStation(number, scroll) {
        station = number;
        document.body.classList.add('tc-guided');
        guide.hidden = false;
        footer.hidden = false;
        if (number === 3) $('tcHypothesisSlot').append(hypothesisLabel, hypothesis);
        else noteHome.after(hypothesisLabel, hypothesis);
        const ready = number === 2 ? !$('tcShowA').disabled : number === 4 ? !$('tcShowAB').disabled : true;
        for (const section of $('main').children) {
            section.classList.toggle('tc-visible', section === guide || section === footer ||
                (section === destinations[number-1] && ready));
        }
        togglePeptide();
        stationLinks.forEach((link,i) => {
            $('tcStep'+(i+1)).hidden = i+1 !== number;
            if (i+1 === number) link.setAttribute('aria-current','step');
            else link.removeAttribute('aria-current');
        });
        $('stationBack').hidden = number === 1;
        $('stationBack').href = '#tcStep'+Math.max(1,number-1);
        $('stationNext').hidden = number === 5;
        $('stationNext').href = '#tcStep'+Math.min(5,number+1);
        $('stationReturn').href = '#tcStep'+number;
        if (ready && (number === 2 || number === 4)) {
            $('tcConfidence').hidden = number !== 4;
            if (!study.models.A && !study.models.B) tcView(number === 2 ? 'A-experiment' : 'A-B');
        }
        const heading = $('tcStep'+number).querySelector('h3');
        heading.tabIndex = -1;
        if (scroll) {
            heading.focus({preventScroll:true});
            guide.scrollIntoView({block:'start'});
        }
    }

    function allTools() {
        document.body.classList.remove('tc-guided');
        noteHome.after(hypothesisLabel, hypothesis);
        station = 0;
        guide.hidden = true;
        footer.hidden = true;
    }

    function followStation() {
        const match = /^#tcStep([1-5])$/.exec(location.hash);
        if (match || location.hash === '#tc5bGuide') {
            showStation(match ? Number(match[1]) : 1, true);
        } else if (location.hash === '#inputHeading' || !location.hash) {
            allTools();
            if (location.hash) $('inputHeading').scrollIntoView();
        }
    }
    window.addEventListener('hashchange',followStation);
    $('stationReturn').addEventListener('click', event => {
        event.preventDefault();
        $('tcStep'+station).querySelector('h3').focus({preventScroll:true});
        guide.scrollIntoView();
    });
