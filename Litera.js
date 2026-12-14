// ==========================================
// DATA PENJUAL  (GANTI DENGAN DATA ASLI TOKO)
// ==========================================
const SELLER = {
    name: "Litera Bookstore",
    merchantId: "ID1023456789012" // NMID QRIS (contoh)
};

// ==========================================
// METODE PEMBAYARAN
// ==========================================
const PAYMENT_METHODS = {
    qris: {
        label: "QRIS", icon: "📱", desc: "Scan dengan aplikasi bank atau e-wallet apa pun",
        fee: 0, uniqueCode: false, expiryHours: 1, options: null
    },
    bank: {
        label: "Transfer Bank", icon: "🏦", desc: "BCA, BNI, Mandiri, BRI",
        optionLabel: "Pilih Bank Tujuan",
        fee: 0, uniqueCode: true, expiryHours: 24,
        options: [
            { id: "bca",     name: "BCA",     account: "1234567890" },
            { id: "bni",     name: "BNI",     account: "0987654321" },
            { id: "mandiri", name: "Mandiri", account: "1230012345678" },
            { id: "bri",     name: "BRI",     account: "0123-01-004567-50-3" }
        ]
    },
    minimarket: {
        label: "Indomaret / Alfamart", icon: "🏪", desc: "Bayar tunai di kasir (biaya layanan Rp 2.500)",
        optionLabel: "Pilih Minimarket",
        fee: 2500, uniqueCode: false, expiryHours: 24,
        options: [
            { id: "indomaret", name: "Indomaret", prefix: "LTR" },
            { id: "alfamart",  name: "Alfamart",  prefix: "88" }
        ]
    },
    ewallet: {
        label: "E-Wallet", icon: "💳", desc: "GoPay, OVO, DANA, ShopeePay",
        optionLabel: "Pilih E-Wallet",
        fee: 0, uniqueCode: true, expiryHours: 24,
        options: [
            { id: "gopay",     name: "GoPay",     prefix: "70001" },
            { id: "ovo",       name: "OVO",       prefix: "39358" },
            { id: "dana",      name: "DANA",      prefix: "88708" },
            { id: "shopeepay", name: "ShopeePay", prefix: "89608" }
        ]
    }
};

// ==========================================
// DATA BUKU (Mockup Database)
// ==========================================
const books = [
    { id: 1, title: "Bumi Manusia", author: "Pramoedya Ananta Toer", price: 150000, category: "Fiksi", img: "Bumi Manusia-Pramoedya Ananta Toer.jpg", stock: 10 },
    { id: 2, title: "Laskar Pelangi", author: "Andrea Hirata", price: 85000, category: "Fiksi", img: "Buku Novel Laskar Pelangi _ Edisi Original.jpg", stock: 15 },
    { id: 3, title: "Filosofi Teras", author: "Henry Manampiring", price: 120000, category: "Non-Fiksi", img: "dy _ -Filosofi Teras-.jpg", stock: 8 },
    { id: 4, title: "Atomic Habits", author: "James Clear", price: 200000, category: "Non-Fiksi", img: "download (3).jpg", stock: 20 },
    { id: 5, title: "Si Kancil", author: "Cerita Rakyat", price: 50000, category: "Anak-anak", img: "Buku Cerita - Kumpulan Dongeng Si Kancil.jpg", stock: 25 },
    { id: 6, title: "One Piece Vol 1", author: "Eiichiro Oda", price: 45000, category: "Komik", img: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?ixlib=rb-1.2.1&auto=format&fit=crop&w=400&q=80", stock: 50 }
];

let cart = [];
let currentUser = null; // { name, email, role }

// ==========================================
// HELPER UMUM
// ==========================================
const rp = n => 'Rp ' + Number(n).toLocaleString('id-ID');

function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function formatDate(ts) {
    return new Date(ts).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

let toastTimer;
function toast(msg) {
    let el = document.getElementById('toast');
    if (!el) {
        el = document.createElement('div');
        el.id = 'toast';
        el.className = 'toast';
        document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
}

function copyText(text, label) {
    const done = () => toast(`${label} disalin`);
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else {
        fallbackCopy(text, done);
    }
}
function fallbackCopy(text, done) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('Gagal menyalin, salin manual ya.'); }
    document.body.removeChild(ta);
}

// ==========================================
// PENYIMPANAN PESANAN (localStorage)
// Agar pesanan customer terlihat oleh admin di browser yang sama.
// ==========================================
const ORDER_KEY = 'litera_orders';
const SEQ_KEY = 'litera_order_seq';
const STOCK_KEY = 'litera_stock';

function loadOrders() {
    try { return JSON.parse(localStorage.getItem(ORDER_KEY)) || []; } catch (e) { return []; }
}
function saveOrders(orders) {
    try { localStorage.setItem(ORDER_KEY, JSON.stringify(orders)); return true; }
    catch (e) { toast('Penyimpanan penuh. Hapus data browser lalu coba lagi.'); return false; }
}
function getOrder(id) { return loadOrders().find(o => o.id === id); }
function updateOrder(id, patch) {
    const orders = loadOrders();
    const i = orders.findIndex(o => o.id === id);
    if (i < 0) return null;
    orders[i] = { ...orders[i], ...patch };
    return saveOrders(orders) ? orders[i] : null;
}
function nextOrderId() {
    let seq = 0;
    try { seq = parseInt(localStorage.getItem(SEQ_KEY) || '0', 10); } catch (e) {}
    seq += 1;
    try { localStorage.setItem(SEQ_KEY, String(seq)); } catch (e) {}
    return 'INV-' + String(seq).padStart(3, '0');
}
// Pesanan yang belum dibayar & melewati batas waktu -> kedaluwarsa
function refreshExpired() {
    const orders = loadOrders();
    let changed = false;
    orders.forEach(o => {
        if (o.status === 'unpaid' && Date.now() > o.expiresAt) { o.status = 'expired'; changed = true; }
    });
    if (changed) saveOrders(orders);
}

function applySavedStock() {
    try {
        const s = JSON.parse(localStorage.getItem(STOCK_KEY) || '{}');
        books.forEach(b => { if (s[b.id] !== undefined) b.stock = s[b.id]; });
    } catch (e) {}
}
function saveStock() {
    try { localStorage.setItem(STOCK_KEY, JSON.stringify(Object.fromEntries(books.map(b => [b.id, b.stock])))); } catch (e) {}
}

const STATUS_INFO = {
    unpaid:   { label: 'Menunggu Pembayaran', cls: 'badge-warning' },
    waiting:  { label: 'Menunggu Validasi',   cls: 'badge-warning' },
    paid:     { label: 'Lunas',               cls: 'badge-success' },
    rejected: { label: 'Bukti Ditolak',       cls: 'badge-danger' },
    expired:  { label: 'Kedaluwarsa',         cls: 'badge-danger' }
};
function statusBadge(status) {
    const s = STATUS_INFO[status] || { label: status, cls: 'badge-warning' };
    return `<span class="badge ${s.cls}">${s.label}</span>`;
}

// ==========================================
// FUNGSI NAVIGASI HALAMAN
// ==========================================
const CUSTOMER_PAGES = ['page-customer-cart', 'page-customer-books', 'page-checkout', 'page-payment'];
let countdownTimer = null;

function showPage(pageId) {
    // Halaman customer wajib login sebagai customer
    if (CUSTOMER_PAGES.includes(pageId) && (!currentUser || currentUser.role !== 'customer')) {
        alert("Silakan login sebagai Customer terlebih dahulu.");
        openModal('login');
        return;
    }

    clearInterval(countdownTimer);

    document.querySelectorAll('.page-section').forEach(el => el.classList.remove('active'));
    document.getElementById(pageId).classList.add('active');
    window.scrollTo({ top: 0 });

    updateNavbar();

    if (pageId === 'page-customer-cart') renderCart();
    if (pageId === 'page-checkout') renderCheckout();
    if (pageId === 'page-customer-books') renderOrders();
    if (pageId === 'page-admin-dashboard') { renderAdminStats(); renderAdminTransactions(); }
}

function updateNavbar() {
    const navLogin = document.getElementById('nav-login');
    const navLogout = document.getElementById('nav-logout');
    const navCart = document.getElementById('nav-cart');
    const navOrders = document.getElementById('nav-orders');
    const navDashboard = document.getElementById('nav-dashboard');

    if (currentUser) {
        navLogin.style.display = 'none';
        navLogout.style.display = 'inline-block';

        if (currentUser.role === 'customer') {
            navCart.style.display = 'inline-block';
            navOrders.style.display = 'inline-block';
            navDashboard.style.display = 'none';
        } else if (currentUser.role === 'admin') {
            navCart.style.display = 'none';
            navOrders.style.display = 'none';
            navDashboard.style.display = 'inline-block';
        }
    } else {
        navLogin.style.display = 'inline-block';
        navLogout.style.display = 'none';
        navCart.style.display = 'none';
        navOrders.style.display = 'none';
        navDashboard.style.display = 'none';
    }
}

// ==========================================
// FUNGSI RENDER BUKU (PENGUNJUNG & ADMIN)
// ==========================================
function renderBooks() {
    const container = document.getElementById('book-list-pengunjung');
    const adminTable = document.getElementById('admin-book-table');

    container.innerHTML = '';
    adminTable.innerHTML = '';

    books.forEach(book => {
        // Render untuk Pengunjung
        container.innerHTML += `
            <div class="book-card">
                <img src="${book.img}" alt="${book.title}">
                <div class="book-info">
                    <h3>${book.title}</h3>
                    <div class="author">${book.author}</div>
                    <div class="price">Rp ${book.price.toLocaleString('id-ID')}</div>
                    <button class="btn-add" onclick="addToCart(${book.id})">+ Keranjang</button>
                </div>
            </div>
        `;

        // Render untuk Admin
        adminTable.innerHTML += `
            <tr>
                <td><img src="${book.img}" style="width: 40px; height: 50px; object-fit: cover; border-radius: 4px;"></td>
                <td>${book.title}</td>
                <td>${book.author}</td>
                <td>Rp ${book.price.toLocaleString('id-ID')}</td>
                <td>${book.stock}</td>
                <td>
                    <button class="btn-outline" style="padding: 5px 10px; font-size: 12px;">Edit</button>
                    <button class="btn-outline" style="padding: 5px 10px; font-size: 12px; border-color: var(--danger); color: var(--danger);">Hapus</button>
                </td>
            </tr>
        `;
    });
}

// ==========================================
// FUNGSI KERANJANG (CUSTOMER)
// ==========================================
function addToCart(bookId) {
    if (!currentUser || currentUser.role !== 'customer') {
        alert("Silakan login sebagai Customer terlebih dahulu untuk menambahkan ke keranjang.");
        openModal('login');
        return;
    }

    const book = books.find(b => b.id === bookId);
    const existingItem = cart.find(item => item.id === bookId);

    if (existingItem) {
        existingItem.qty += 1;
    } else {
        cart.push({ ...book, qty: 1 });
    }
    toast(`${book.title} ditambahkan ke keranjang`);
    renderCart();
}

function renderCart() {
    const container = document.getElementById('cart-items-container');
    const summary = document.getElementById('cart-summary');

    if (cart.length === 0) {
        container.innerHTML = '<p style="text-align:center; color: var(--text-light);">Keranjang Anda masih kosong.</p>';
        summary.style.display = 'none';
        return;
    }

    summary.style.display = 'block';

    let totalPrice = 0;
    let totalItems = 0;
    let html = '';

    cart.forEach(item => {
        totalPrice += item.price * item.qty;
        totalItems += item.qty;

        html += `
            <div class="cart-item">
                <img src="${item.img}" alt="${item.title}">
                <div style="flex:1;">
                    <h4>${item.title}</h4>
                    <p style="color: var(--text-light); font-size: 14px;">Rp ${item.price.toLocaleString('id-ID')} x ${item.qty}</p>
                </div>
                <div style="font-weight: 700;">Rp ${(item.price * item.qty).toLocaleString('id-ID')}</div>
                <button onclick="removeFromCart(${item.id})" style="background:none; color: var(--danger); font-size: 18px;">&times;</button>
            </div>
        `;
    });

    container.innerHTML = html;
    document.getElementById('total-items').innerText = totalItems;
    document.getElementById('total-price').innerText = `Rp ${totalPrice.toLocaleString('id-ID')}`;
}

function removeFromCart(bookId) {
    cart = cart.filter(item => item.id !== bookId);
    renderCart();
}

// Tombol "Lanjut ke Pembayaran" di keranjang
function checkout() {
    if (cart.length === 0) return;
    checkoutState = { method: null, option: null };
    showPage('page-checkout');
}

// ==========================================
// CHECKOUT: PILIH METODE PEMBAYARAN
// ==========================================
let checkoutState = { method: null, option: null };

function cartSubtotal() { return cart.reduce((s, i) => s + i.price * i.qty, 0); }

function selectMethod(key) {
    checkoutState.method = key;
    checkoutState.option = PAYMENT_METHODS[key].options ? null : key;
    renderCheckout();
}
function selectOption(id) {
    checkoutState.option = id;
    renderCheckout();
}

function renderCheckout() {
    // Metode
    document.getElementById('pay-methods').innerHTML = Object.entries(PAYMENT_METHODS).map(([key, m]) => `
        <div class="pay-method ${checkoutState.method === key ? 'selected' : ''}" onclick="selectMethod('${key}')">
            <div class="pay-icon">${m.icon}</div>
            <div><strong>${m.label}</strong><small>${m.desc}</small></div>
        </div>
    `).join('');

    // Sub-opsi (bank / minimarket / e-wallet)
    const m = PAYMENT_METHODS[checkoutState.method];
    const sub = document.getElementById('pay-sub-options');
    if (m && m.options) {
        sub.innerHTML = `<h4>${m.optionLabel}</h4><div class="option-pills">` +
            m.options.map(o => `<button type="button" class="pill ${checkoutState.option === o.id ? 'selected' : ''}" onclick="selectOption('${o.id}')">${o.name}</button>`).join('') +
            '</div>';
    } else {
        sub.innerHTML = '';
    }

    // Ringkasan
    const subtotal = cartSubtotal();
    const fee = m ? m.fee : 0;
    const ready = m && checkoutState.option;
    const itemsHtml = cart.map(i => `<div class="line"><span>${escapeHtml(i.title)} x ${i.qty}</span><span>${rp(i.price * i.qty)}</span></div>`).join('');

    document.getElementById('checkout-summary').innerHTML = `
        <h3>Ringkasan Pesanan</h3>
        ${itemsHtml}
        <div class="row" style="margin-top:12px;"><span>Subtotal</span><span>${rp(subtotal)}</span></div>
        ${fee ? `<div class="row"><span>Biaya layanan</span><span>${rp(fee)}</span></div>` : ''}
        ${m && m.uniqueCode ? `<div class="row"><span>Kode unik</span><span>3 digit</span></div><div class="note">Kode unik ditambahkan ke total agar pembayaran Anda mudah dikenali.</div>` : ''}
        <div class="row total"><span>Total${m && m.uniqueCode ? ' (di luar kode unik)' : ''}</span><span>${rp(subtotal + fee)}</span></div>
        <button class="btn-primary" style="width:100%; margin-top:15px;" ${ready ? '' : 'disabled'} onclick="createOrder()">Buat Pesanan & Bayar</button>
        ${ready ? '' : '<div class="note" style="text-align:center; margin-top:10px;">Pilih metode pembayaran terlebih dahulu.</div>'}
    `;
}

function randomDigits(n) {
    let s = '';
    for (let i = 0; i < n; i++) s += Math.floor(Math.random() * 10);
    return s;
}

function createOrder() {
    const m = PAYMENT_METHODS[checkoutState.method];
    if (!m || !checkoutState.option || cart.length === 0) return;

    // Cek stok
    for (const item of cart) {
        const b = books.find(x => x.id === item.id);
        if (b && item.qty > b.stock) {
            toast(`Stok "${b.title}" tinggal ${b.stock}. Kurangi jumlahnya di keranjang.`);
            return;
        }
    }

    const id = nextOrderId();
    const subtotal = cartSubtotal();
    const fee = m.fee;
    const uniqueCode = m.uniqueCode ? Math.floor(Math.random() * 400) + 100 : 0;
    const total = subtotal + fee + uniqueCode;

    const opt = m.options ? m.options.find(o => o.id === checkoutState.option) : null;
    let payCode = '';
    if (checkoutState.method === 'qris') payCode = `LITERA-QRIS|${id}|${total}`;
    else if (checkoutState.method === 'bank') payCode = opt.account;
    else payCode = opt.prefix + randomDigits(checkoutState.method === 'minimarket' ? 10 : 11);

    const order = {
        id,
        ownerEmail: currentUser.email,
        ownerName: currentUser.name,
        items: cart.map(i => ({ id: i.id, title: i.title, qty: i.qty, price: i.price })),
        subtotal, fee, uniqueCode, total,
        method: checkoutState.method,
        option: checkoutState.option,
        payCode,
        createdAt: Date.now(),
        expiresAt: Date.now() + m.expiryHours * 3600 * 1000,
        status: 'unpaid',
        proof: null,
        proofAt: null,
        rejectReason: null
    };

    const orders = loadOrders();
    orders.push(order);
    if (!saveOrders(orders)) return;

    cart = [];
    checkoutState = { method: null, option: null };
    showPayment(id);
}

// ==========================================
// HALAMAN PEMBAYARAN
// ==========================================
let currentOrderId = null;
let pendingProof = null;

function showPayment(orderId) {
    currentOrderId = orderId;
    pendingProof = null;
    refreshExpired();
    showPage('page-payment');
    renderPayment();
}

function optionName(o) {
    const m = PAYMENT_METHODS[o.method];
    if (!m.options) return m.label;
    const opt = m.options.find(x => x.id === o.option);
    return `${m.label} - ${opt ? opt.name : ''}`;
}

function detailRow(label, value, copyValue, big) {
    const copyBtn = copyValue
        ? `<button class="btn-copy" onclick="copyText('${copyValue}', '${label}')">Salin</button>` : '';
    return `<div class="detail-row">
        <span class="label">${label}</span>
        <span class="detail-right"><span class="value ${big ? 'big' : ''}">${value}</span>${copyBtn}</span>
    </div>`;
}

function stepperHTML(o) {
    const labels = ['Pesanan Dibuat', 'Lakukan Pembayaran', 'Upload Bukti Bayar', 'Validasi Admin', 'Selesai'];
    // posisi langkah aktif per status
    let current = 1; let failedAt = -1;
    if (o.status === 'unpaid') current = 1;
    else if (o.status === 'rejected') { current = 2; failedAt = 2; }
    else if (o.status === 'waiting') current = 3;
    else if (o.status === 'paid') current = 5;
    else if (o.status === 'expired') { current = 1; failedAt = 1; }

    return '<div class="stepper">' + labels.map((l, i) => {
        let cls = '';
        if (i === failedAt) cls = 'failed';
        else if (i < current) cls = 'done';
        else if (i === current) cls = 'current';
        return `<div class="step ${cls}">${i + 1}. ${l}</div>`;
    }).join('') + '</div>';
}

function instructionHTML(o) {
    const m = PAYMENT_METHODS[o.method];
    const opt = m.options ? m.options.find(x => x.id === o.option) : null;
    const nominal = detailRow('Nominal Bayar', rp(o.total), String(o.total), true);
    const uniqueNote = o.uniqueCode ? `<p style="font-size:13px; color:var(--text-light); margin-top:8px;">Transfer sesuai nominal <strong>sampai 3 digit terakhir</strong> (sudah termasuk kode unik ${o.uniqueCode}).</p>` : '';
    let body = '';
    let steps = [];

    if (o.method === 'qris') {
        body = `
            <div class="qris-card">
                <div class="qris-head"><span class="qris-logo">QRIS</span><span>${SELLER.name}</span></div>
                <div id="qris-box"></div>
                <div class="qris-foot">NMID: ${SELLER.merchantId}<strong>${rp(o.total)}</strong></div>
            </div>`;
        steps = [
            'Buka aplikasi mobile banking atau e-wallet yang mendukung QRIS (GoPay, OVO, DANA, ShopeePay, dll).',
            'Pilih menu Scan / Bayar, lalu arahkan kamera ke kode QR di atas.',
            'Pastikan nama merchant dan nominal sesuai, lalu konfirmasi pembayaran.',
            'Screenshot bukti pembayaran yang muncul, lalu upload di bawah.'
        ];
    } else if (o.method === 'bank') {
        body = detailRow('Bank Tujuan', opt.name) +
               detailRow('Nomor Rekening', opt.account, opt.account.replace(/\D/g, ''), true) +
               detailRow('Atas Nama', SELLER.name) +
               nominal + uniqueNote;
        steps = [
            'Buka aplikasi mobile banking, internet banking, atau ATM.',
            `Pilih Transfer, lalu masukkan nomor rekening ${opt.name} di atas.`,
            'Masukkan nominal sesuai total pembayaran, tepat sampai digit terakhir.',
            'Simpan bukti transfer (screenshot atau foto struk), lalu upload di bawah.'
        ];
    } else if (o.method === 'minimarket') {
        body = detailRow('Bayar di', opt.name) +
               detailRow('Kode Pembayaran', o.payCode, o.payCode, true) +
               nominal;
        steps = [
            `Datang ke kasir ${opt.name} terdekat.`,
            `Sebutkan ingin membayar "${SELLER.name}" dan tunjukkan kode pembayaran di atas.`,
            'Bayar tunai sesuai nominal (sudah termasuk biaya layanan Rp 2.500).',
            'Foto struk pembayaran dari kasir, lalu upload di bawah.'
        ];
    } else if (o.method === 'ewallet') {
        body = detailRow('E-Wallet', opt.name) +
               detailRow('Nomor Pembayaran', o.payCode, o.payCode, true) +
               nominal + uniqueNote;
        steps = [
            `Buka aplikasi ${opt.name}.`,
            'Pilih menu Bayar / Transfer, lalu masukkan nomor pembayaran di atas.',
            'Periksa nominal, lalu konfirmasi dengan PIN.',
            'Screenshot bukti pembayaran, lalu upload di bawah.'
        ];
    }

    return `
        <div class="pay-card">
            <h3>${m.icon} ${optionName(o)}</h3>
            ${body}
            <ol class="how-to">${steps.map(s => `<li>${s}</li>`).join('')}</ol>
        </div>`;
}

function uploadHTML(o) {
    if (o.status === 'unpaid' || o.status === 'rejected') {
        return `
        <div class="pay-card">
            <h3>Upload Bukti Pembayaran</h3>
            ${o.status === 'rejected' ? `<div class="alert alert-danger"><strong>Bukti sebelumnya ditolak.</strong><br>Alasan: ${escapeHtml(o.rejectReason || 'Tidak sesuai')}. Silakan upload bukti yang benar.</div>` : ''}
            <p style="font-size:14px; color:var(--text-light); margin-bottom:12px;">Pesanan baru diproses setelah bukti pembayaran dikirim dan divalidasi admin.</p>
            <label class="upload-drop" for="proof-input"><span id="upload-hint">📎 Pilih foto / screenshot bukti pembayaran (JPG, PNG)</span></label>
            <input type="file" id="proof-input" accept="image/*" hidden onchange="handleProofSelected(event)">
            <img id="proof-preview" class="proof-preview" alt="Pratinjau bukti" style="display:none;">
            <button class="btn-primary" id="btn-send-proof" style="width:100%; margin-top:10px;" disabled onclick="submitProof()">Kirim Bukti Pembayaran</button>
        </div>`;
    }
    if (o.status === 'waiting') {
        return `
        <div class="pay-card">
            <h3>Bukti Pembayaran Terkirim</h3>
            <div class="alert alert-warning">Bukti dikirim pada ${formatDate(o.proofAt)}. Admin sedang memeriksa pembayaran Anda.</div>
            <img src="${o.proof}" class="proof-preview" alt="Bukti pembayaran">
        </div>`;
    }
    if (o.status === 'paid') {
        return `
        <div class="pay-card">
            <h3>Pembayaran Terverifikasi</h3>
            <div class="alert alert-success">Pembayaran Anda sudah divalidasi. Pesanan sedang diproses.</div>
            <img src="${o.proof}" class="proof-preview" alt="Bukti pembayaran">
        </div>`;
    }
    return `
        <div class="pay-card">
            <h3>Pesanan Kedaluwarsa</h3>
            <div class="alert alert-danger">Batas waktu pembayaran sudah lewat. Silakan buat pesanan baru.</div>
            <button class="btn-primary" onclick="showPage('page-pengunjung')">Kembali ke Katalog</button>
        </div>`;
}

function renderPayment() {
    const c = document.getElementById('payment-container');
    const o = getOrder(currentOrderId);
    clearInterval(countdownTimer);
    if (!o) { c.innerHTML = '<p>Pesanan tidak ditemukan.</p>'; return; }

    const needsPay = o.status === 'unpaid' || o.status === 'rejected';

    const countdown = o.status === 'unpaid'
        ? `<div class="countdown-box"><span>Selesaikan pembayaran dalam</span><strong id="countdown">--:--:--</strong></div>` : '';

    const itemsHtml = o.items.map(i => `<div class="row"><span>${escapeHtml(i.title)} x ${i.qty}</span><span>${rp(i.price * i.qty)}</span></div>`).join('');

    c.innerHTML = `
        ${stepperHTML(o)}
        <div class="payment-layout">
            <div>
                ${countdown}
                ${needsPay ? instructionHTML(o) : ''}
                ${uploadHTML(o)}
            </div>
            <div class="cart-summary" style="margin-top:0;">
                <h3 style="margin-bottom:12px; color:var(--primary-dark);">Pesanan #${o.id}</h3>
                <div class="row"><span>Status</span><span>${statusBadge(o.status)}</span></div>
                <div class="row"><span>Tanggal</span><span>${formatDate(o.createdAt)}</span></div>
                <div class="row"><span>Metode</span><span>${optionName(o)}</span></div>
                <hr style="margin:12px 0; border:0; border-top:1px solid #cbd5e0;">
                ${itemsHtml}
                <div class="row"><span>Subtotal</span><span>${rp(o.subtotal)}</span></div>
                ${o.fee ? `<div class="row"><span>Biaya layanan</span><span>${rp(o.fee)}</span></div>` : ''}
                ${o.uniqueCode ? `<div class="row"><span>Kode unik</span><span>${rp(o.uniqueCode)}</span></div>` : ''}
                <div class="row total"><span>Total</span><span>${rp(o.total)}</span></div>
            </div>
        </div>`;

    if (o.method === 'qris' && needsPay) drawQR(o);
    if (o.status === 'unpaid') startCountdown(o);
}

function drawQR(o) {
    const box = document.getElementById('qris-box');
    if (!box) return;
    box.innerHTML = '';
    if (typeof QRCode === 'undefined') {
        box.innerHTML = '<p class="qr-fail">QR gagal dimuat. Periksa koneksi internet lalu muat ulang halaman.</p>';
        return;
    }
    new QRCode(box, { text: o.payCode, width: 220, height: 220, colorDark: '#1a365d', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
}

function startCountdown(o) {
    const tick = () => {
        const el = document.getElementById('countdown');
        if (!el) { clearInterval(countdownTimer); return; }
        const left = o.expiresAt - Date.now();
        if (left <= 0) {
            clearInterval(countdownTimer);
            updateOrder(o.id, { status: 'expired' });
            renderPayment();
            return;
        }
        const h = String(Math.floor(left / 3600000)).padStart(2, '0');
        const m = String(Math.floor(left % 3600000 / 60000)).padStart(2, '0');
        const s = String(Math.floor(left % 60000 / 1000)).padStart(2, '0');
        el.textContent = `${h}:${m}:${s}`;
    };
    tick();
    countdownTimer = setInterval(tick, 1000);
}

// ---- Upload bukti bayar ----
function compressImage(file, maxSize = 900) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = e => {
            const img = new Image();
            img.onload = () => {
                const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(img.width * scale);
                canvas.height = Math.round(img.height * scale);
                canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', 0.75));
            };
            img.onerror = reject;
            img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

async function handleProofSelected(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
        toast('File harus berupa gambar (JPG atau PNG).');
        e.target.value = '';
        return;
    }
    if (file.size > 8 * 1024 * 1024) {
        toast('Ukuran gambar maksimal 8 MB.');
        e.target.value = '';
        return;
    }
    try {
        pendingProof = await compressImage(file);
        const preview = document.getElementById('proof-preview');
        preview.src = pendingProof;
        preview.style.display = 'block';
        document.getElementById('upload-hint').textContent = '✅ ' + file.name + ' (klik untuk ganti)';
        document.getElementById('btn-send-proof').disabled = false;
    } catch (err) {
        pendingProof = null;
        toast('Gambar tidak bisa dibaca. Coba file lain.');
    }
}

function submitProof() {
    if (!pendingProof) { toast('Upload bukti pembayaran terlebih dahulu.'); return; }
    const o = updateOrder(currentOrderId, {
        status: 'waiting', proof: pendingProof, proofAt: Date.now(), rejectReason: null
    });
    if (!o) return;
    pendingProof = null;
    toast('Bukti pembayaran terkirim. Menunggu validasi admin.');
    renderPayment();
}

// ==========================================
// RIWAYAT PESANAN & BUKU SAYA (CUSTOMER)
// ==========================================
function renderOrders() {
    refreshExpired();
    const mine = loadOrders().filter(o => o.ownerEmail === currentUser.email).reverse();
    const tbody = document.getElementById('order-history-table');

    if (!mine.length) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:var(--text-light);">Belum ada transaksi.</td></tr>';
    } else {
        tbody.innerHTML = mine.map(o => {
            const needsPay = o.status === 'unpaid' || o.status === 'rejected';
            return `<tr>
                <td>#${o.id}</td>
                <td>${formatDate(o.createdAt)}</td>
                <td>${optionName(o)}</td>
                <td>${rp(o.total)}</td>
                <td>${statusBadge(o.status)}</td>
                <td><button class="btn-outline" style="padding:5px 10px; font-size:12px;" onclick="showPayment('${o.id}')">${needsPay ? 'Bayar / Upload Bukti' : 'Lihat Detail'}</button></td>
            </tr>`;
        }).join('');
    }

    // Buku dari pesanan yang sudah lunas
    const paid = mine.filter(o => o.status === 'paid');
    const titles = [];
    paid.forEach(o => o.items.forEach(i => { if (!titles.includes(i.title)) titles.push(i.title); }));
    document.getElementById('purchased-books').innerHTML = titles.length
        ? '<div class="purchased-list">' + titles.map(t => `<span>📘 ${escapeHtml(t)}</span>`).join('') + '</div>'
        : '<p style="color: var(--text-light);">Belum ada pembelian yang lunas.</p>';
}

// ==========================================
// ADMIN: VALIDASI TRANSAKSI
// ==========================================
function renderAdminStats() {
    refreshExpired();
    const orders = loadOrders();
    const sales = orders.filter(o => o.status === 'paid').reduce((s, o) => s + o.total, 0);
    const pending = orders.filter(o => o.status === 'waiting').length;
    document.getElementById('stat-sales').innerText = rp(sales);
    document.getElementById('stat-pending').innerText = pending;
}

function renderAdminTransactions() {
    refreshExpired();
    const tbody = document.getElementById('admin-transaction-table');
    const orders = loadOrders().slice().reverse();

    if (!orders.length) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:var(--text-light);">Belum ada transaksi.</td></tr>';
        return;
    }

    tbody.innerHTML = orders.map(o => {
        const proofCell = o.proof
            ? `<a href="#" style="color:var(--primary-light)" onclick="viewProof('${o.id}'); return false;">Lihat Bukti</a>`
            : '<span style="color:var(--text-light)">Belum ada</span>';
        const actions = o.status === 'waiting'
            ? `<button class="btn-primary" style="padding:5px 10px; font-size:12px;" onclick="validateOrder('${o.id}')">Validasi</button>
               <button class="btn-outline" style="padding:5px 10px; font-size:12px; border-color: var(--danger); color: var(--danger);" onclick="rejectOrder('${o.id}')">Tolak</button>`
            : '-';
        return `<tr>
            <td>#${o.id}</td>
            <td>${escapeHtml(o.ownerName)}</td>
            <td>${optionName(o)}</td>
            <td>${rp(o.total)}</td>
            <td>${proofCell}</td>
            <td>${statusBadge(o.status)}</td>
            <td>${actions}</td>
        </tr>`;
    }).join('');
}

function viewProof(orderId) {
    const o = getOrder(orderId);
    if (!o || !o.proof) return;
    document.getElementById('proof-modal-title').innerText = `Bukti Pembayaran #${o.id}`;
    document.getElementById('proof-modal-body').innerHTML = `
        <div class="detail-row"><span class="label">Pelanggan</span><span class="value" style="font-size:15px;">${escapeHtml(o.ownerName)}</span></div>
        <div class="detail-row"><span class="label">Metode</span><span class="value" style="font-size:15px;">${optionName(o)}</span></div>
        <div class="detail-row"><span class="label">Nominal harus dibayar</span><span class="value" style="font-size:15px;">${rp(o.total)}</span></div>
        <img src="${o.proof}" class="proof-preview" alt="Bukti pembayaran">`;
    document.getElementById('proof-modal').classList.add('active');
}
function closeProofModal() {
    document.getElementById('proof-modal').classList.remove('active');
}

function validateOrder(orderId) {
    const o = getOrder(orderId);
    if (!o || o.status !== 'waiting') return;
    if (!o.proof) { toast('Tidak bisa divalidasi: bukti pembayaran belum diunggah.'); return; }

    if (!updateOrder(orderId, { status: 'paid', paidAt: Date.now() })) return;

    // Kurangi stok
    o.items.forEach(i => {
        const b = books.find(x => x.id === i.id);
        if (b) b.stock = Math.max(0, b.stock - i.qty);
    });
    saveStock();
    renderBooks();
    renderAdminTransactions();
    renderAdminStats();
    toast(`Pesanan #${orderId} divalidasi.`);
}

function rejectOrder(orderId) {
    const reason = prompt('Alasan penolakan bukti pembayaran:', 'Nominal atau bukti tidak sesuai');
    if (reason === null) return;
    updateOrder(orderId, { status: 'rejected', rejectReason: reason.trim() || 'Tidak sesuai', proof: null, proofAt: null });
    renderAdminTransactions();
    renderAdminStats();
    toast(`Bukti pesanan #${orderId} ditolak. Customer bisa upload ulang.`);
}

// ==========================================
// FUNGSI AUTHENTICATION (LOGIN/REGISTER)
// ==========================================
let isLoginMode = true;

function openModal(mode) {
    document.getElementById('auth-modal').classList.add('active');
    if (mode === 'login') {
        isLoginMode = true;
        document.getElementById('modal-title').innerText = "Login ke Litera";
        document.getElementById('name-group').style.display = 'none';
        document.getElementById('btn-submit-auth').innerText = "Login";
        document.getElementById('toggle-auth-text').innerText = "Belum punya akun? ";
        document.getElementById('toggle-auth-link').innerText = "Register";
    } else {
        isLoginMode = false;
        document.getElementById('modal-title').innerText = "Daftar Akun Baru";
        document.getElementById('name-group').style.display = 'block';
        document.getElementById('btn-submit-auth').innerText = "Register";
        document.getElementById('toggle-auth-text').innerText = "Sudah punya akun? ";
        document.getElementById('toggle-auth-link').innerText = "Login";
    }
}

function closeModal() {
    document.getElementById('auth-modal').classList.remove('active');
}

function toggleAuthMode(e) {
    e.preventDefault();
    openModal(isLoginMode ? 'register' : 'login');
}

function handleAuth(e) {
    e.preventDefault();
    const name = document.getElementById('input-name').value;
    const email = document.getElementById('input-email').value.trim().toLowerCase();
    const role = document.getElementById('input-role').value;

    // Simulasi Autentikasi
    if (isLoginMode) {
        // Login logic (Mockup)
        currentUser = { name: email.split('@')[0], email: email, role: role };
        alert(`Berhasil login sebagai ${role}!`);
    } else {
        // Register logic (Mockup)
        currentUser = { name: name || email.split('@')[0], email: email, role: role };
        alert(`Akun berhasil dibuat! Selamat datang ${currentUser.name}.`);
    }

    closeModal();
    updateNavbar();

    // Arahkan ke halaman yang sesuai
    if (currentUser.role === 'admin') {
        showPage('page-admin-dashboard');
    } else {
        showPage('page-pengunjung');
    }
}

function logout() {
    currentUser = null;
    cart = [];
    updateNavbar();
    showPage('page-pengunjung');
    alert("Anda telah logout.");
}

// ==========================================
// FUNGSI SIDEBAR ADMIN
// ==========================================
function showAdminTab(tabId) {
    document.querySelectorAll('.admin-tab').forEach(t => t.style.display = 'none');
    document.getElementById(tabId).style.display = 'block';

    document.querySelectorAll('.sidebar ul li').forEach(li => li.classList.remove('active'));
    const activeLi = document.querySelector(`.sidebar ul li[onclick*="'${tabId}'"]`);
    if (activeLi) activeLi.classList.add('active');

    if (tabId === 'admin-transactions') renderAdminTransactions();
    if (tabId === 'admin-dashboard') renderAdminStats();
}

// ==========================================
// INISIALISASI
// ==========================================
applySavedStock();
renderBooks();
updateNavbar();
