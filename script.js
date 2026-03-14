// เปลี่ยน URL เป็น relative path เพื่อให้ทำงานได้ทั้งบนเครื่องและใน Docker
const API_URL = '/api/watches';

// 1. ระบบแนะนำนาฬิกาอัจฉริยะ (Gemini's Smart Choice)
function updateRecommendation(watches) {
    const recSection = document.getElementById('recommendationSection');
    const recCard = document.getElementById('recommendedWatch');

    if (watches && watches.length > 0) {
        // กรองนาฬิกาที่มีราคาสูงมาสุ่มแนะนำ (ใช้ฐาน 36 บาทต่อดอลลาร์ตามโค้ดคุณ)
        const premiumPicks = watches.filter(w => (w.Price * 36) > 100000);
        const pick = premiumPicks.length > 0 
            ? premiumPicks[Math.floor(Math.random() * premiumPicks.length)] 
            : watches[0];

        recSection.style.display = 'block';
        recCard.innerHTML = `
            <div class="rec-info">
                <span class="rec-tag" style="background: #00ff88; color: #000; padding: 2px 8px; border-radius: 4px; font-size: 0.8rem; font-weight: bold;">Gemini's Smart Choice</span>
                <h4 style="margin:10px 0; font-size:1.6rem; color: #fff;">${pick.Brand}</h4>
                <p style="color:#94a3b8;">วัสดุ: ${pick['Case material'] || 'N/A'} | สภาพ: ${pick.Condition || 'N/A'}</p>
                <div class="price" style="font-size:1.6rem; margin-top:8px; color: #00ff88;">฿${((pick.Price || 0) * 36).toLocaleString()}</div>
            </div>
            <button class="view-btn" onclick="scrollToWatch('${pick.Brand}')" style="margin-top: 10px; cursor: pointer; padding: 8px 16px; background: #00ff88; border: none; border-radius: 8px; font-weight: bold;">🔍 ดูรายละเอียด</button>
        `;
    } else {
        recSection.style.display = 'none';
    }
}

// 2. ดึงข้อมูลจาก API
async function fetchWatches() {
    const tableBody = document.getElementById('watchData');
    const searchTerm = document.getElementById('searchInput').value;
    const material = document.getElementById('materialFilter').value;
    const priceFilter = document.getElementById('priceFilter').value;

    // แสดง Loader ระหว่างรอข้อมูล
    tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center;"><div class="loader">กำลังเข้าถึง Cloud Database...</div></td></tr>`;

    try {
        const response = await fetch(`${API_URL}?search=${encodeURIComponent(searchTerm)}&material=${encodeURIComponent(material)}`);
        let watches = await response.json();

        // กรองราคาฝั่ง Client (เนื่องจาก API ไม่ได้รองรับการกรองช่วงราคา)
        if (priceFilter !== 'all') {
            watches = watches.filter(w => {
                const thb = (w.Price || 0) * 36;
                if (priceFilter === 'low') return thb < 50000;
                if (priceFilter === 'mid') return thb >= 50000 && thb <= 200000;
                if (priceFilter === 'high') return thb > 200000;
                return true;
            });
        }
        
        renderTable(watches);
        updateRecommendation(watches);
    } catch (error) {
        console.error('Error:', error);
        tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:#ff4d4d; padding:20px;">⚠️ ไม่สามารถโหลดข้อมูลได้</td></tr>`;
    }
}

// 3. แสดงผลตาราง
function renderTable(watchesToDisplay) {
    const tableBody = document.getElementById('watchData');
    tableBody.innerHTML = '';

    if (watchesToDisplay.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:20px;">ไม่พบข้อมูลที่ตรงกับเงื่อนไข</td></tr>`;
        return;
    }

    watchesToDisplay.forEach(watch => {
        const priceTHB = (watch.Price || 0) * 36;
        let pLevel = priceTHB < 50000 ? "Budget" : priceTHB <= 200000 ? "Standard" : "Luxury";
        let pClass = priceTHB < 50000 ? "badge-low" : priceTHB <= 200000 ? "badge-mid" : "badge-high";

        const tr = document.createElement('tr');
        tr.style.cursor = "pointer";
        tr.innerHTML = `
            <td><span class="brand-badge" style="font-weight:bold;">${watch.Brand}</span></td>
            <td>${watch.Shape || 'Classic'}</td>
            <td>${watch['Case material'] || '-'}</td>
            <td><span class="price-badge ${pClass}">${pLevel}</span></td>
            <td>${watch.Condition || 'Used'}</td>
            <td class="price" style="color: #00ff88; font-weight: bold;">฿${priceTHB.toLocaleString()}</td>
        `;

        tr.onclick = () => showDurabilityModal(watch);
        tableBody.appendChild(tr);
    });
}

// 4. ระบบ Pop-up วิเคราะห์ความทนทาน
function showDurabilityModal(watch) {
    const modal = document.getElementById('watchModal');
    const modalBody = document.getElementById('modalBody');
    const material = watch['Case material'] || '';
    const isTough = material.includes('Steel') || material.includes('Titanium') || material.includes('Platinum');

    modalBody.innerHTML = `
        <div class="modal-header" style="text-align: center; border-bottom: 1px solid #333; padding-bottom: 15px;">
            <h2 style="color: #00ff88; margin-bottom: 5px;">🛡️ Durability Analysis</h2>
            <p style="color: #fcf6ba; font-size: 1.2rem; margin-bottom: 20px;">${watch.Brand} (${watch.Shape || 'Classic'})</p>
        </div>
        <div class="durability-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-top: 20px;">
            <div class="durability-item" style="background: rgba(255,255,255,0.05); padding: 15px; border-radius: 12px; border: 1px solid rgba(0,255,136,0.1);">
                <label style="display:block; font-size:0.7rem; color:#94a3b8; text-transform:uppercase;">Water Resist</label>
                <span style="font-weight:bold; color:#60a5fa;">💧 100m (Sport)</span>
            </div>
            <div class="durability-item" style="background: rgba(255,255,255,0.05); padding: 15px; border-radius: 12px; border: 1px solid rgba(0,255,136,0.1);">
                <label style="display:block; font-size:0.7rem; color:#94a3b8; text-transform:uppercase;">Shockproof</label>
                <span style="font-weight:bold; color:#fbbf24;">🔨 ${isTough ? 'High Grade' : 'Standard'}</span>
            </div>
            <div class="durability-item" style="background: rgba(255,255,255,0.05); padding: 15px; border-radius: 12px; border: 1px solid rgba(0,255,136,0.1);">
                <label style="display:block; font-size:0.7rem; color:#94a3b8; text-transform:uppercase;">Durability Level</label>
                <span style="font-weight:bold; color:#00ff88;">${isTough ? '⭐⭐⭐⭐⭐' : '⭐⭐⭐'}</span>
            </div>
            <div class="durability-item" style="background: rgba(255,255,255,0.05); padding: 15px; border-radius: 12px; border: 1px solid rgba(0,255,136,0.1);">
                <label style="display:block; font-size:0.7rem; color:#94a3b8; text-transform:uppercase;">Verification</label>
                <span style="font-weight:bold; color:#fff;">✓ Cloud Verified</span>
            </div>
        </div>
        <div style="margin-top:20px; color:#94a3b8; font-size:0.8rem; font-style: italic; text-align: center;">
            * วิเคราะห์จากวัสดุ: ${material}
        </div>
    `;
    modal.style.display = "block";
}

// 5. การปิด Modal
document.querySelector('.close-modal').onclick = () => {
    document.getElementById('watchModal').style.display = "none";
};

window.onclick = (event) => {
    const modal = document.getElementById('watchModal');
    if (event.target == modal) {
        modal.style.display = "none";
    }
};

// 6. ฟังก์ชันสำหรับการคลิกจากปุ่มแนะนำ
function scrollToWatch(brandName) {
    document.getElementById('searchInput').value = brandName;
    fetchWatches();
}

// 7. Event Listeners
document.getElementById('searchInput').addEventListener('input', debounce(fetchWatches, 300));
document.getElementById('materialFilter').addEventListener('change', fetchWatches);
document.getElementById('priceFilter').addEventListener('change', fetchWatches);

document.getElementById('resetBtn').addEventListener('click', () => {
    document.getElementById('searchInput').value = '';
    document.getElementById('materialFilter').value = '';
    document.getElementById('priceFilter').value = 'all';
    fetchWatches();
});

// Helper: ป้องกันการส่ง request ถี่เกินไปตอนพิมพ์
function debounce(func, wait) {
    let timeout;
    return function() {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, arguments), wait);
    };
}

// โหลดข้อมูลครั้งแรก
fetchWatches();