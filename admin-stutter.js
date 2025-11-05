document.addEventListener('DOMContentLoaded', () => {
    const STORAGE_KEY = 'stutterPracticeTexts';
    const textForm = document.getElementById('text-form');
    const practiceTextInput = document.getElementById('practice-text');
    const submitBtn = document.getElementById('submit-btn');
    const textList = document.getElementById('text-list');

    let editingId = null;

    const getTexts = () => JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    const saveTexts = (texts) => localStorage.setItem(STORAGE_KEY, JSON.stringify(texts));

    const renderTexts = () => {
        const texts = getTexts();
        textList.innerHTML = '';
        if (texts.length === 0) {
            textList.innerHTML = '<p style="text-align:center; color:#999;">هیچ متنی یافت نشد.</p>';
            return;
        }
        texts.forEach(text => {
            const div = document.createElement('div');
            div.className = 'content-item';
            div.innerHTML = `
                <p>${text.text}</p>
                <div class="content-actions">
                    <button class="btn btn-danger" onclick="deleteText(${text.id})">حذف</button>
                </div>
            `;
            textList.appendChild(div);
        });
    };

    window.deleteText = (id) => {
        if (confirm('آیا از حذف این متن مطمئن هستید؟')) {
            let texts = getTexts();
            texts = texts.filter(t => t.id !== id);
            saveTexts(texts);
            renderTexts();
        }
    };

    textForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = practiceTextInput.value.trim();
        if (!text) {
            alert('لطفاً متن را وارد کنید.');
            return;
        }

        let texts = getTexts();
        const newText = { id: Date.now(), text: text };
        texts.push(newText);

        saveTexts(texts);
        renderTexts();
        textForm.reset();
    });

    // مقداردهی اولیه
    renderTexts();
});