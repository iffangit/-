// ตัวแปรเก็บสถานะการทำงาน
let isEvaluating = false;
let scoreSelectionType = 'random45';
let checkInterval = null;

// รับคำสั่งจาก Popup
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    if (request.action === "startEval") {
        startEvalProcess();
    }
});

function loadStateAndRun() {
    chrome.storage.local.get(['autoEvalActive', 'scoreType'], function(result) {
        if (result.autoEvalActive) {
            isEvaluating = true;
            scoreSelectionType = result.scoreType || 'random45';
            startEvalProcess();
        }
    });
}
loadStateAndRun();

function startEvalProcess() {
    if (checkInterval) {
        clearInterval(checkInterval);
    }
    
    chrome.storage.local.get(['autoEvalActive', 'scoreType'], function(result) {
        isEvaluating = result.autoEvalActive === true;
        scoreSelectionType = result.scoreType || 'random45';
        
        if (isEvaluating) {
            setTimeout(processPage, 1000);
            
            checkInterval = setInterval(() => {
                chrome.storage.local.get(['autoEvalActive'], function(res) {
                    if (res.autoEvalActive) {
                        processPage();
                    } else {
                        clearInterval(checkInterval);
                    }
                });
            }, 1000);
        }
    });
}

function processPage() {
    if (!isEvaluating) return;

    // --- 1. หน้า "รวมรายวิชา" ---
    const evalButtons = Array.from(document.querySelectorAll('a, button')).filter(el => {
        const text = (el.innerText || el.textContent || '').trim();
        return text.includes('ประเมิน') && 
               (el.classList.contains('btn-warning') || el.classList.contains('btn') || 
                (typeof el.className === 'string' && (el.className.includes('warning') || el.className.includes('orange'))));
    });

    if (evalButtons.length > 0) {
        if (checkInterval) clearInterval(checkInterval);
        setTimeout(() => { evalButtons[0].click(); }, 1000);
        return;
    }

    // --- 2. หน้า "ฟอร์มประเมิน" ---
    const saveButton = document.getElementById('save') || 
                       Array.from(document.querySelectorAll('button, input[type="submit"]')).find(b => {
                           const txt = (b.innerText || b.value || '').trim();
                           return txt.includes('บันทึก') || txt.includes('Save') || txt.includes('Submit');
                       });
                       
    if (saveButton) {
        const selects = document.querySelectorAll('select');
        let filledAmt = 0;
        
        selects.forEach(select => {
            let targetOptions = [];
            for (let i = 0; i < select.options.length; i++) {
                const txt = select.options[i].text.trim();
                
                if (scoreSelectionType === 'random45') {
                    if (txt.includes('5') || txt.includes('4')) targetOptions.push(i);
                } else if (scoreSelectionType === 'random34') {
                    if (txt.includes('4') || txt.includes('3')) targetOptions.push(i);
                } else {
                    // แบบ Fix คะแนน (1, 2, 3, 4, 5)
                    if (txt.includes(scoreSelectionType)) targetOptions.push(i);
                }
            }
            
            if (targetOptions.length > 0) {
                let randIdx = targetOptions[Math.floor(Math.random() * targetOptions.length)];
                select.selectedIndex = randIdx;
                select.dispatchEvent(new Event('change', { bubbles: true }));
                filledAmt++;
            }
        });

        if (filledAmt > 0) {
            if (checkInterval) clearInterval(checkInterval);
            setTimeout(() => { saveButton.click(); }, 250);
            return;
        }
    }

    // --- 3. เช็คว่าเสร็จหรือยัง ---
    const hasTable = document.querySelectorAll('table').length > 0 || document.querySelectorAll('tr').length > 5;
    const bodyText = document.body.innerText || '';
    
    if (evalButtons.length === 0 && !saveButton && hasTable && (bodyText.includes('ประเมิน') || bodyText.includes('พอใจ'))) {
         chrome.storage.local.set({ autoEvalActive: false }, function() {
             isEvaluating = false;
             if (checkInterval) clearInterval(checkInterval);
             setTimeout(() => {
                 alert("🎉 บอททำงานเสร็จสมบูรณ์! ประเมินครบทุกวิชาแล้วครับ");
             }, 1000);
         });
    }
}
