document.addEventListener('DOMContentLoaded', () => {
    const btnStart = document.getElementById('btnStart');
    const btnStop = document.getElementById('btnStop');
    const scoreType = document.getElementById('scoreType');
    const statusText = document.getElementById('statusText');
    const statusCard = document.getElementById('statusCard');

    // โหลดสถานะล่าสุดจาก Chrome Storage
    chrome.storage.local.get(['autoEvalActive', 'scoreType'], (result) => {
        if (result.autoEvalActive) {
            setUIActive();
            scoreType.value = result.scoreType || 'random45';
        } else {
            setUIStandby();
            if (result.scoreType) {
                scoreType.value = result.scoreType;
            }
        }
    });

    function setUIActive() {
        btnStart.style.display = 'none';
        btnStop.style.display = 'flex';
        statusText.innerText = 'กำลังประเมินอัตโนมัติ...';
        
        statusCard.classList.remove('status-standby');
        statusCard.classList.add('status-active');
        
        const icon = statusCard.querySelector('.status-icon');
        icon.className = 'fa-solid fa-spinner fa-spin status-icon';
        statusCard.classList.add('pulse');
    }

    function setUIStandby() {
        btnStart.style.display = 'flex';
        btnStop.style.display = 'none';
        statusText.innerText = 'รอการสั่งงาน';
        
        statusCard.classList.remove('status-active');
        statusCard.classList.remove('pulse');
        statusCard.classList.add('status-standby');
        
        const icon = statusCard.querySelector('.status-icon');
        icon.className = 'fa-solid fa-circle-info status-icon';
    }

    // เริ่มการทำงาน
    btnStart.addEventListener('click', () => {
        const type = scoreType.value;
        chrome.storage.local.set({ 
            autoEvalActive: true,
            scoreType: type
        }, () => {
            setUIActive();
            
            // ส่งคำสั่งไปยัง Tabs ที่เปิดอยู่
            chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
                if (tabs[0]) {
                    chrome.tabs.sendMessage(tabs[0].id, {action: "startEval"});
                }
            });
        });
    });

    // หยุดการทำงาน
    btnStop.addEventListener('click', () => {
        chrome.storage.local.set({ autoEvalActive: false }, () => {
            setUIStandby();
            statusText.innerText = 'หยุดการทำงานแล้ว';
            const icon = statusCard.querySelector('.status-icon');
            icon.className = 'fa-solid fa-circle-pause status-icon';
            statusCard.classList.add('status-standby');
        });
    });
});
