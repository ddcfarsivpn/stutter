document.addEventListener('DOMContentLoaded', () => {
    // --- عناصر DOM ---
    const screens = document.querySelectorAll('.screen');
    const startSetupBtn = document.getElementById('start-setup-btn');
    const beginTrainingBtn = document.getElementById('begin-training-btn');
    const startPracticeBtn = document.getElementById('start-practice-btn');
    const stopPracticeBtn = document.getElementById('stop-practice-btn');
    const practiceAgainBtn = document.getElementById('practice-again-btn');

    const textSelect = document.getElementById('text-select');
    const bpmSlider = document.getElementById('bpm-slider');
    const bpmDisplay = document.getElementById('bpm-display');
    const userScoreSpan = document.getElementById('user-score');
    const sessionScoreSpan = document.getElementById('session-score');

    const textToReadP = document.getElementById('text-to-read');
    const transcriptionDiv = document.getElementById('transcription');
    const finalTranscriptionP = document.getElementById('final-transcription');
    const canvas = document.getElementById('metronome-canvas');
    const ctx = canvas.getContext('2d');

    // --- متغیرهای حالت ---
    let metronomeInterval = null;
    let recognition = null;
    let isRecognizing = false;
    let finalTranscript = '';
    let currentText = '';
    let userScore = 0;
    let sessionScore = 0;

    const STORAGE_KEY_TEXTS = 'stutterPracticeTexts';
    const STORAGE_KEY_SCORE = 'stutterTrainerScore';

    const defaultTexts = [
        { id: 1, text: "آسمان آبی است و ابرها در آن شناورند. پرندگان با آواز خوش خود به این زیبایی می‌افزایند." },
        { id: 2, text: "هر روز صبح، خورشید با درخشش خود دنیا را روشن می‌کند. این یک هدیه طبیعی و باارزش است که باید قدردان آن باشیم." },
        { id: 3, text: "کتاب خواندن، در را به دنیایی از دانش و تخیل باز می‌کند. با هر صفحه، به یک سفر جدید می‌رویم." }
    ];

    // --- توابع امتیازدهی ---
    const getScore = () => parseInt(localStorage.getItem(STORAGE_KEY_SCORE) || '0');
    const updateScore = (points) => {
        userScore += points;
        localStorage.setItem(STORAGE_KEY_SCORE, userScore.toString());
        displayScore();
    };
    const displayScore = () => {
        userScoreSpan.textContent = userScore;
    };

    // --- توابع کمکی ---
    const showScreen = (screenId) => {
        screens.forEach(screen => screen.classList.remove('active'));
        document.getElementById(screenId).classList.add('active');
    };

    // --- توابع مترونوم ---
    const startMetronome = (bpm) => {
        stopMetronome();
        const interval = 60000 / bpm;
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const playClick = () => {
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            oscillator.frequency.value = 800;
            oscillator.type = 'sine';
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.1);
        };
        metronomeInterval = setInterval(() => { playClick(); animateBeat(); }, interval);
    };
    const stopMetronome = () => {
        if (metronomeInterval) { clearInterval(metronomeInterval); metronomeInterval = null; }
    };
    const animateBeat = () => {
        let radius = 10, maxRadius = 60, growing = true;
        const draw = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.beginPath();
            ctx.arc(canvas.width / 2, canvas.height / 2, radius, 0, 2 * Math.PI);
            ctx.fillStyle = 'rgba(25, 118, 210, 0.5)';
            ctx.fill();
            if (growing) { radius += 3; if (radius >= maxRadius) growing = false; } 
            else { radius -= 2; if (radius <= 10) return; }
            requestAnimationFrame(draw);
        };
        draw();
    };

    // --- توابع تشخیص گفتار ---
    const setupSpeechRecognition = () => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) { alert("مرورگر شما از Speech Recognition پشتیبانی نمی‌کند."); return null; }
        recognition = new SpeechRecognition();
        recognition.lang = 'fa-IR'; recognition.continuous = true; recognition.interimResults = true;
        recognition.onresult = (event) => {
            let interimTranscript = '';
            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                if (event.results[i].isFinal) { finalTranscript += transcript + ' '; } 
                else { interimTranscript += transcript; }
            }
            transcriptionDiv.innerHTML = `<strong>شما می‌گویید:</strong> ${finalTranscript}<span style="color: #555;">${interimTranscript}</span>`;
        };
        recognition.onerror = (event) => { console.error('Speech recognition error:', event.error); transcriptionDiv.textContent = `خطا: ${event.error}`; };
        recognition.onend = () => { isRecognizing = false; };
        return recognition;
    };
    
    // --- توابع مدیریت متن ---
    const loadTexts = () => {
        const stored = localStorage.getItem(STORAGE_KEY_TEXTS);
        // اگر چیزی ذخیره نشده بود، از متن‌های پیش‌فرض استفاده کن
        return stored ? JSON.parse(stored) : defaultTexts;
    };
    const populateTextSelect = () => {
        const texts = loadTexts();
        textSelect.innerHTML = '';
        texts.forEach((textObject) => { // --- اصلاح ۱: نام متغیر را به textObject تغییر دادیم
            const option = document.createElement('option');
            option.value = textObject.id; // بهتر است از id به عنوان مقدار استفاده کنیم
            // --- اصلاح ۲: به جای کل شیء، فقط بخش text را نمایش می‌دهیم
            const textContent = textObject.text;
            option.textContent = textContent.length > 50 ? textContent.substring(0, 50) + '...' : textContent;
            textSelect.appendChild(option);
        });
    };

    // --- رویدادها ---
    startSetupBtn.addEventListener('click', () => showScreen('setup-screen'));

    bpmSlider.addEventListener('input', (e) => { bpmDisplay.textContent = e.target.value; });

    beginTrainingBtn.addEventListener('click', () => {
        const texts = loadTexts();
        const selectedTextId = textSelect.value; // مقدار برابر با id است
        const selectedTextObject = texts.find(t => t.id == selectedTextId); // شیء را بر اساس id پیدا کن
        
        if (selectedTextObject) {
            currentText = selectedTextObject.text; // --- اصلاح ۳: متن را از شیء استخراج کن
            textToReadP.textContent = currentText;
            showScreen('training-screen');
        } else {
            alert("خطا در پیدا کردن متن انتخاب شده.");
        }
    });

    startPracticeBtn.addEventListener('click', () => {
        if (!recognition) { recognition = setupSpeechRecognition(); if (!recognition) return; }
        const bpm = parseInt(bpmSlider.value);
        startMetronome(bpm);
        recognition.start();
        isRecognizing = true;
        finalTranscript = '';
        transcriptionDiv.textContent = '... در حال شنیدن شما';
        sessionScore = 0;
        
        updateScore(10);
        sessionScore += 10;
        
        startPracticeBtn.disabled = true;
        stopPracticeBtn.disabled = false;
    });

    stopPracticeBtn.addEventListener('click', () => {
        stopMetronome();
        if (isRecognizing) { recognition.stop(); }
        
        const spokenWords = finalTranscript.trim().split(/\s+/).filter(w => w.length > 0).length;
        const bonusPoints = Math.floor(spokenWords / 5) * 5;
        updateScore(50 + bonusPoints);
        sessionScore += 50 + bonusPoints;

        finalTranscriptionP.textContent = finalTranscript || 'متنی ضبط نشد.';
        sessionScoreSpan.textContent = sessionScore;
        showScreen('results-screen');
        
        startPracticeBtn.disabled = false;
        stopPracticeBtn.disabled = true;
    });

    practiceAgainBtn.addEventListener('click', () => showScreen('setup-screen'));

    // --- مقداردهی اولیه ---
    userScore = getScore();
    displayScore();
    populateTextSelect();
});
// ثبت Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(registration => {
        console.log('ServiceWorker registration successful with scope: ', registration.scope);
      })
      .catch(err => {
        console.log('ServiceWorker registration failed: ', err);
      });
  });
}