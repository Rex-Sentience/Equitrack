/* ================================================= */
/* EquiTrack General Script (script.js) - FINAL      */
/* ================================================= */

document.addEventListener('DOMContentLoaded', () => {
    // ------------------------------------------------------------------
    // 0. Auth & RBAC (login.html + guard halaman admin)
    // ------------------------------------------------------------------
    const EquiAuth = (() => {
        const SESSION_KEY = 'equitrack_session';
        const CSRF_KEY = 'equitrack_csrf';
        const generateToken = (length = 32) => {
            const bytes = new Uint8Array(length);
            crypto.getRandomValues(bytes);
            return btoa(String.fromCharCode(...bytes));
        };
        const getSession = () => {
            try {
                const raw = sessionStorage.getItem(SESSION_KEY);
                return raw ? JSON.parse(raw) : null;
            } catch { return null; }
        };
        const setSession = (session) => {
            sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
            document.cookie = `${CSRF_KEY}=${session.csrfToken}; SameSite=Lax; path=/`;
        };
        const clearSession = () => {
            sessionStorage.removeItem(SESSION_KEY);
            document.cookie = `${CSRF_KEY}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
        };
        const login = ({ username, password, role }) => {
            const validAdmin = username === 'admin' && password === 'Admin@123' && role === 'admin';
            const validUser = username === 'user' && password === 'User@123' && role === 'customer';
            if (!validAdmin && !validUser) return { ok: false, message: 'Kredensial tidak valid' };
            const token = generateToken(48);
            const csrfToken = generateToken(24);
            const session = { username, role, token, csrfToken, loginAt: Date.now() };
            setSession(session);
            return { ok: true, session };
        };
        const logout = () => clearSession();
        const requireRole = (required) => {
            const s = getSession();
            return !!(s && s.role === required);
        };
        return { getSession, login, logout, requireRole };
    })();

    const urlParams = new URLSearchParams(window.location.search);
    const redirectTarget = urlParams.get('redirect');
    const isAdminPage = /admin-.*\.html$|dashboard\.html$/i.test(window.location.pathname);
    if (isAdminPage && !EquiAuth.requireRole('admin')) {
        const here = encodeURIComponent(window.location.pathname.replace(/^.*\//, ''));
        window.location.href = `login.html?redirect=${here}`;
        return;
    }

    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value.trim();
            const password = document.getElementById('password').value;
            const role = document.getElementById('role').value;
            const result = EquiAuth.login({ username, password, role });
            if (!result.ok) { alert(result.message); return; }
            const target = redirectTarget || (role === 'admin' ? 'dashboard.html' : 'index.html');
            window.location.href = target;
        });
    }

    const headerEl = document.querySelector('.main-header .header-content');
    if (headerEl && EquiAuth.getSession()) {
        const btn = document.createElement('button');
        btn.className = 'btn-submit';
        btn.style.position = 'absolute';
        btn.style.left = '20px';
        btn.style.top = '50%';
        btn.style.transform = 'translateY(-50%)';
        btn.innerHTML = '<i class="fas fa-sign-out-alt"></i> Logout';
        btn.addEventListener('click', () => { EquiAuth.logout(); window.location.href = 'index.html'; });
        headerEl.appendChild(btn);
    }

    // ------------------------------------------------------------------
    // 1. Dashboard Tab Functionality (dashboard.html)
    // ------------------------------------------------------------------
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabContents = document.querySelectorAll('.tab-content');

    const showTab = (tabId, currentButton) => {
        // Sembunyikan semua konten
        tabContents.forEach(content => {
            content.style.display = 'none';
        });

        // Hapus kelas aktif dari semua tombol
        tabButtons.forEach(button => {
            button.classList.remove('active');
        });

        // Tampilkan konten yang dipilih
        const selectedContent = document.getElementById(tabId);
        if (selectedContent) {
            selectedContent.style.display = 'block';
        }

        // Tambahkan kelas aktif ke tombol yang diklik
        if (currentButton) {
            currentButton.classList.add('active');
        }
    };

    // Pasang event listener untuk tombol tab
    tabButtons.forEach(button => {
        button.addEventListener('click', (event) => {
            // Logika sederhana untuk mendapatkan ID tab berdasarkan teks tombol
            const buttonText = event.target.textContent.toLowerCase();
            const tabId = buttonText.includes('riding') ? 'riding' 
                        : buttonText.includes('archery') ? 'archery' 
                        : 'master';
            showTab(tabId, event.target);
        });
    });

    // Inisialisasi: tampilkan tab yang aktif saat load (hanya jika di dashboard.html)
    if (document.getElementById('riding')) {
        const activeTabButton = document.querySelector('.tab-button.active');
        if (activeTabButton) {
            const initialTabId = activeTabButton.textContent.toLowerCase().includes('riding') ? 'riding' 
                               : activeTabButton.textContent.toLowerCase().includes('archery') ? 'archery' 
                               : 'master';
            showTab(initialTabId, activeTabButton);
        }
    }

    // ------------------------------------------------------------------
    // 2. Donation Form Logic (feed-donation.html)
    // ------------------------------------------------------------------
    const jumlahInput = document.getElementById('jumlah'); 
    if (jumlahInput) {
        const metodeSelect = document.getElementById('metode');
        const form = jumlahInput.closest('form');

        // --- A. Format Rupiah Otomatis saat mengetik ---
        jumlahInput.addEventListener('input', function(e) {
            let value = e.target.value.replace(/[^0-9]/g, ''); // Hapus semua non-angka
            if (value) {
                // Ubah ke format IDR: 10000 -> 10.000
                value = new Intl.NumberFormat('id-ID').format(value);
                e.target.value = value;
            }
        });

        // --- B. Validasi dan Simulasi Konfirmasi Pembayaran ---
        form.addEventListener('submit', (e) => {
            e.preventDefault(); // Mencegah pengiriman form
            
            // Hapus format Rupiah untuk validasi angka
            const rawAmount = jumlahInput.value.replace(/\./g, '');
            const amount = parseInt(rawAmount);

            if (isNaN(amount) || amount < 5000) {
                alert('Mohon masukkan jumlah donasi yang valid, minimal Rp 5.000.');
                jumlahInput.focus();
                return;
            }

            if (metodeSelect.value === "") {
                alert('Mohon pilih metode pembayaran.');
                metodeSelect.focus();
                return;
            }

            const donaturName = document.getElementById('donatur').value || 'Hamba Allah';
            const selectedMethod = metodeSelect.options[metodeSelect.selectedIndex].text;
            const formattedAmount = `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`;
            
            let message = `Terima kasih, ${donaturName}, atas donasi ${formattedAmount} untuk Carrots Charity! 🙏\n\n`;
            
            if (metodeSelect.value === 'bank_transfer') {
                message += `Anda memilih **${selectedMethod}**. Mohon transfer ke:\n`;
                message += `Bank BCA: 1234567890 (a.n. EquiTrack Stable)\n`;
                message += `Bank Mandiri: 0987654321 (a.n. EquiTrack Stable)\n`;
                message += `Mohon transfer sesuai nominal agar mudah diverifikasi.`;
            } else if (metodeSelect.value === 'QRIS') {
                message += `Anda memilih **QRIS**. Silakan scan QR code pembayaran. (Simulasi QRIS akan ditampilkan)\n`;
                message += `URL QRIS Simulasi: `; 
            } else {
                 message += `Anda memilih **${selectedMethod}**. Petunjuk pembayaran akan dikirimkan via email/WhatsApp.`;
            }

            alert(message);
        });
    }

    // ------------------------------------------------------------------
    // 3. Reusable Booking Form Logic (Riding, HBA, Archery)
    // ------------------------------------------------------------------
    
    // Fungsi untuk menginisialisasi setiap formulir booking
    const initializeBookingForm = (form) => {
        const waktuSelect = form.querySelector('#waktu');
        const tanggalInput = form.querySelector('#tanggal');
        const nightChargeCheckbox = form.querySelector('#night-charge');
        const nightChargeField = form.querySelector('#night-charge-field');
        const formTitle = document.querySelector('.header-content h1').textContent;
        
        // Menyiapkan tanggal hari ini (YYYY-MM-DD)
        const today = new Date();
        const yyyy = today.getFullYear();
        let mm = today.getMonth() + 1; 
        let dd = today.getDate();

        if (dd < 10) dd = '0' + dd;
        if (mm < 10) mm = '0' + mm;

        const todayString = `${yyyy}-${mm}-${dd}`;
        
        // --- A. Validasi Tanggal Minimum ---
        if (tanggalInput) {
            tanggalInput.setAttribute('min', todayString);
        }
        
        // --- B. Logika Night Charge (Hanya untuk Riding dan HBA, karena Archery tidak punya checkbox) ---
        // Logika ini hanya dijalankan jika elemen night-charge ditemukan di formulir
        if (waktuSelect && nightChargeCheckbox && nightChargeField) {
            const updateNightCharge = () => {
                const selectedTime = waktuSelect.value;
                // Sesi malam didefinisikan sebagai 19:10-20:10 dan 20:10-21:10
                const isNightSession = selectedTime.includes('19:10') || selectedTime.includes('20:10');

                if (isNightSession) {
                    nightChargeCheckbox.checked = true;
                    nightChargeCheckbox.disabled = true;
                    nightChargeField.style.backgroundColor = '#fff3cd'; // Aksen kuning
                } else {
                    nightChargeCheckbox.checked = false;
                    nightChargeCheckbox.disabled = true; // Nonaktifkan agar pengguna tidak salah input
                    nightChargeField.style.backgroundColor = 'transparent';
                }
            };

            waktuSelect.addEventListener('change', updateNightCharge);
            updateNightCharge(); // Panggil saat inisialisasi
        }
        
        // --- C. Validasi Form Sebelum Submit ---
        form.addEventListener('submit', (e) => {
            // Memastikan tanggal tidak di masa lalu (membandingkan tanggal saja, mengabaikan waktu)
            if (tanggalInput && new Date(tanggalInput.value + 'T00:00:00') < new Date(todayString + 'T00:00:00')) {
                e.preventDefault();
                alert('Tanggal booking tidak boleh di masa lalu. Silakan pilih tanggal yang valid.');
                return;
            } 
            
            if (waktuSelect && waktuSelect.value === "") {
                 e.preventDefault();
                 alert('Mohon pilih Waktu Sesi terlebih dahulu.');
                 return;
            }

            // Jika lolos validasi, tampilkan simulasi sukses
            e.preventDefault();
            const whatsapp = form.querySelector('#whatsapp').value;
            alert(`${formTitle} berhasil didaftarkan! Admin akan menghubungi Anda via WhatsApp (${whatsapp}) untuk konfirmasi pembayaran.`);
        });
    };

    // Terapkan logika booking ke semua formulir yang memiliki input 'nama' (dianggap sebagai formulir booking)
    document.querySelectorAll('form').forEach(form => {
        if (form.querySelector('#nama')) {
            initializeBookingForm(form);
        }
    });

    // ------------------------------------------------------------------
    // 4. Admin CRUD (inventory, data transaksi, jadwal)
    // ------------------------------------------------------------------
    const tableContainer = document.querySelector('.data-table-container');
    if (tableContainer) {
        tableContainer.addEventListener('click', (e) => {
            const btn = e.target.closest('button[data-action]');
            if (!btn) return;
            const action = btn.getAttribute('data-action');
            const row = btn.closest('tr');
            if (action === 'delete') {
                if (confirm('Hapus baris ini?')) row.remove();
            } else if (action === 'edit') {
                const cells = Array.from(row.children);
                const newValues = cells.map((td, i) => {
                    if (td.querySelector('button')) return td.textContent; // skip action cell
                    const current = td.textContent.trim();
                    return prompt(`Ubah kolom #${i+1}`, current) ?? current;
                });
                let j = 0;
                cells.forEach((td) => {
                    if (td.querySelector('button')) return;
                    td.textContent = newValues[j++];
                });
            }
        });
    }

    const addInventoryBtn = document.getElementById('add-inventory');
    if (addInventoryBtn) {
        addInventoryBtn.addEventListener('click', () => {
            const id = prompt('ID Barang', 'NEWID');
            const nama = prompt('Nama Item', 'Item Baru');
            const jenis = prompt('Jenis', 'Peralatan');
            const status = prompt('Status', 'Siap Digunakan');
            const lokasi = prompt('Lokasi', 'Gudang');
            if (!id || !nama) return;
            const tbody = document.querySelector('.data-table tbody');
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${id}</td>
                <td>${nama}</td>
                <td>${jenis}</td>
                <td>${status}</td>
                <td>${lokasi}</td>
                <td>
                    <button class="btn-submit" style="background-color:#007bff" data-action="edit">Edit</button>
                    <button class="btn-submit" style="background-color:#dc3545" data-action="delete">Hapus</button>
                </td>`;
            tbody.appendChild(tr);
        });
    }

    const addTransactionBtn = document.getElementById('add-transaction');
    if (addTransactionBtn) {
        addTransactionBtn.addEventListener('click', () => {
            const id = prompt('ID Transaksi', '#NEW');
            const layanan = prompt('Layanan', 'Riding');
            const nama = prompt('Nama/Peserta', 'Pengunjung');
            const tanggal = prompt('Tanggal', '01/12/2025');
            const detail = prompt('Detail Paket/Donasi', 'Paket A');
            const status = prompt('Status', 'Lunas');
            if (!id || !layanan) return;
            const tbody = document.querySelector('.data-table tbody');
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${id}</td>
                <td>${layanan}</td>
                <td>${nama}</td>
                <td>${tanggal}</td>
                <td>${detail}</td>
                <td>${status}</td>
                <td>
                    <button class="btn-submit" style="background-color:#007bff" data-action="edit">Edit</button>
                    <button class="btn-submit" style="background-color:#dc3545" data-action="delete">Hapus</button>
                </td>`;
            tbody.appendChild(tr);
        });
    }

    const addScheduleBtn = document.getElementById('add-schedule');
    if (addScheduleBtn) {
        addScheduleBtn.addEventListener('click', () => {
            const id = prompt('ID Sesi', 'SESNEW');
            const tanggal = prompt('Tanggal', '01/12/2025');
            const waktu = prompt('Waktu', '09:00 - 10:00');
            const layanan = prompt('Layanan', 'Riding Class');
            const peserta = prompt('Peserta/Keterangan', 'Nama');
            const status = prompt('Status', 'Terjadwal');
            if (!id || !tanggal) return;
            const tbody = document.querySelector('.data-table tbody');
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${id}</td>
                <td>${tanggal}</td>
                <td>${waktu}</td>
                <td>${layanan}</td>
                <td>${peserta}</td>
                <td>${status}</td>
                <td>
                    <button class="btn-submit" style="background-color:#007bff" data-action="edit">Edit</button>
                    <button class="btn-submit" style="background-color:#dc3545" data-action="delete">Hapus</button>
                </td>`;
            tbody.appendChild(tr);
        });
    }

    // ------------------------------------------------------------------
    // 5. Admin Reports Analytics (canvas chart)
    // ------------------------------------------------------------------
    if (document.body.innerHTML.includes('Laporan Keuangan')) {
        const container = document.querySelector('.report-summary');
        if (container) {
            const canvas = document.createElement('canvas');
            canvas.width = 600; canvas.height = 260; canvas.style.marginTop = '20px';
            container.appendChild(canvas);
            const ctx = canvas.getContext('2d');
            const data = { labels: ['Pemasukan','Pengeluaran'], values: [35800000, 15000000] };
            const colors = ['#28a745', '#dc3545'];
            const max = Math.max(...data.values);
            const barW = 120; const gap = 80; const baseY = 220; const scale = 180 / max;
            data.values.forEach((v, i) => {
                const h = v * scale;
                const x = 80 + i * (barW + gap);
                ctx.fillStyle = colors[i];
                ctx.fillRect(x, baseY - h, barW, h);
                ctx.fillStyle = '#333';
                ctx.textAlign = 'center'; ctx.font = '14px Open Sans';
                ctx.fillText(data.labels[i], x + barW/2, baseY + 18);
                ctx.fillText(`Rp ${new Intl.NumberFormat('id-ID').format(v)}`, x + barW/2, baseY - h - 8);
            });
        }
    }

    // ------------------------------------------------------------------
    // 6. Shop: katalog, pencarian, keranjang, checkout, rating/ulasan
    // ------------------------------------------------------------------
    if (document.getElementById('app-shop')) { return; }
    const catalogEl = document.getElementById('catalog');
    if (catalogEl) {
        const products = [
            { id: 'P001', name: 'Pelana Tipe A', price: 850000, category: 'Peralatan' },
            { id: 'P002', name: 'Helm Riding', price: 450000, category: 'Peralatan' },
            { id: 'P003', name: 'Sarung Tangan', price: 120000, category: 'Peralatan' },
            { id: 'P004', name: 'Perawatan Kuda Premium', price: 250000, category: 'Perawatan' },
            { id: 'P005', name: 'Busur Latihan', price: 600000, category: 'Archery' },
        ];

        const session = (typeof EquiAuth !== 'undefined') ? EquiAuth.getSession() : null;
        const cartKey = `equitrack_cart_${session ? session.username : 'guest'}`;
        const ordersKey = 'equitrack_orders';
        const reviewsKey = 'equitrack_reviews';
        const getCart = () => { try { return JSON.parse(localStorage.getItem(cartKey)) || []; } catch { return []; } };
        const setCart = (c) => localStorage.setItem(cartKey, JSON.stringify(c));
        const getOrders = () => { try { return JSON.parse(localStorage.getItem(ordersKey)) || []; } catch { return []; } };
        const setOrders = (o) => localStorage.setItem(ordersKey, JSON.stringify(o));
        const getReviews = () => { try { return JSON.parse(localStorage.getItem(reviewsKey)) || {}; } catch { return {}; } };
        const setReviews = (r) => localStorage.setItem(reviewsKey, JSON.stringify(r));

        const renderCatalog = (list) => {
            catalogEl.innerHTML = '';
            list.forEach(p => {
                const a = document.createElement('a');
                a.href = '#'; a.className = 'card'; a.style.display = 'block';
                a.innerHTML = `<div class="card-icon"><i class="fas fa-box"></i></div>
                               <h2>${p.name}</h2>
                               <p>Rp ${new Intl.NumberFormat('id-ID').format(p.price)} • ${p.category}</p>
                               <div style="text-align:center;margin-top:10px">
                                   <button class="btn-submit" data-add="${p.id}"><i class="fas fa-cart-plus"></i> Tambah</button>
                               </div>`;
                catalogEl.appendChild(a);
            });
        };

        const renderCart = () => {
            const cartEl = document.getElementById('cart');
            const cart = getCart();
            if (!cartEl) return;
            if (cart.length === 0) { cartEl.innerHTML = '<p>Keranjang kosong.</p>'; return; }
            let total = 0;
            const list = document.createElement('div');
            cart.forEach(item => {
                const p = products.find(x => x.id === item.id);
                const line = document.createElement('div');
                const price = p.price * item.qty; total += price;
                line.style.display = 'flex'; line.style.justifyContent = 'space-between'; line.style.margin = '8px 0';
                line.innerHTML = `<span>${p.name} x ${item.qty}</span><strong>Rp ${new Intl.NumberFormat('id-ID').format(price)}</strong>
                                  <button class="btn-submit" style="background-color:#dc3545" data-remove="${p.id}">Hapus</button>`;
                list.appendChild(line);
            });
            const summary = document.createElement('p');
            summary.style.textAlign = 'right'; summary.innerHTML = `<strong>Total: Rp ${new Intl.NumberFormat('id-ID').format(total)}</strong>`;
            cartEl.innerHTML = ''; cartEl.appendChild(list); cartEl.appendChild(summary);
        };

        const searchInput = document.getElementById('search');
        const applySearch = () => {
            const q = (searchInput.value || '').toLowerCase();
            const filtered = products.filter(p => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
            renderCatalog(filtered);
        };

        renderCatalog(products);
        renderCart();

        catalogEl.addEventListener('click', (e) => {
            const btn = e.target.closest('button[data-add]');
            if (!btn) return;
            e.preventDefault();
            const id = btn.getAttribute('data-add');
            const cart = getCart();
            const idx = cart.findIndex(i => i.id === id);
            if (idx >= 0) cart[idx].qty += 1; else cart.push({ id, qty: 1 });
            setCart(cart); renderCart();
        });
        document.getElementById('cart').addEventListener('click', (e) => {
            const btn = e.target.closest('button[data-remove]');
            if (!btn) return;
            const id = btn.getAttribute('data-remove');
            const cart = getCart().filter(i => i.id !== id);
            setCart(cart); renderCart();
        });

        if (searchInput) searchInput.addEventListener('input', applySearch);

        const checkoutBtn = document.getElementById('checkout');
        if (checkoutBtn) {
            checkoutBtn.addEventListener('click', () => {
                const cart = getCart();
                if (cart.length === 0) { alert('Keranjang kosong'); return; }
                const id = `ORD${Date.now()}`;
                const items = cart.map(c => ({ id: c.id, qty: c.qty }));
                const total = cart.reduce((sum, c) => {
                    const p = products.find(x => x.id === c.id); return sum + p.price * c.qty;
                }, 0);
                const orders = getOrders();
                orders.push({ id, date: new Date().toLocaleDateString('id-ID'), total, items, user: session ? session.username : 'guest' });
                setOrders(orders);
                setCart([]);
                alert('Checkout berhasil! Order disimpan ke riwayat.');
                window.location.href = 'profile.html';
            });
        }

        const reviewSelect = document.getElementById('review-product');
        const starsEl = document.getElementById('stars');
        const reviewText = document.getElementById('review-text');
        const submitReview = document.getElementById('submit-review');
        const reviewsList = document.getElementById('reviews');
        if (reviewSelect && starsEl && submitReview && reviewsList) {
            products.forEach(p => {
                const opt = document.createElement('option'); opt.value = p.id; opt.textContent = p.name; reviewSelect.appendChild(opt);
            });
            let currentRating = 0;
            const renderStars = () => {
                starsEl.innerHTML = '';
                for (let i=1;i<=5;i++) {
                    const b = document.createElement('button');
                    b.className = 'btn-submit'; b.style.backgroundColor = i<=currentRating ? '#f7a800' : '#EBF5EB';
                    b.style.color = i<=currentRating ? '#333' : '#1D4A25';
                    b.textContent = '★'; b.style.marginRight = '6px';
                    b.addEventListener('click', () => { currentRating = i; renderStars(); });
                    starsEl.appendChild(b);
                }
            };
            renderStars();
            const refreshReviews = () => {
                const all = getReviews();
                const entries = Object.entries(all);
                if (entries.length === 0) { reviewsList.innerHTML = '<p>Belum ada ulasan.</p>'; return; }
                reviewsList.innerHTML = '';
                entries.forEach(([pid, arr]) => {
                    arr.forEach(r => {
                        const p = products.find(x => x.id === pid);
                        const div = document.createElement('div');
                        div.style.margin = '8px 0';
                        div.innerHTML = `<strong>${p ? p.name : pid}</strong> • Rating ${r.rating}/5 • ${r.user}<br>${r.text}`;
                        reviewsList.appendChild(div);
                    })
                });
            };
            refreshReviews();
            submitReview.addEventListener('click', () => {
                const pid = reviewSelect.value; if (!pid) return;
                if (currentRating === 0) { alert('Pilih rating'); return; }
                const text = reviewText.value.trim(); if (!text) { alert('Tulis ulasan'); return; }
                const all = getReviews();
                all[pid] = all[pid] || [];
                all[pid].push({ rating: currentRating, text, user: session ? session.username : 'guest' });
                setReviews(all);
                reviewText.value = ''; currentRating = 0; renderStars(); refreshReviews();
                alert('Ulasan dikirim!');
            });
        }
    }

    // ------------------------------------------------------------------
    // 7. Profile: tampilkan info akun & riwayat transaksi
    // ------------------------------------------------------------------
    const ordersBody = document.getElementById('orders-body');
    const userInfo = document.getElementById('user-info');
    if (ordersBody && userInfo) {
        const session = (typeof EquiAuth !== 'undefined') ? EquiAuth.getSession() : null;
        userInfo.innerHTML = session ? `<p><strong>Username:</strong> ${session.username}</p>
                                       <p><strong>Peran:</strong> ${session.role}</p>
                                       <p><strong>Login:</strong> ${new Date(session.loginAt).toLocaleString('id-ID')}</p>`
                                    : '<p>Belum login. Beberapa fitur mungkin terbatas.</p>';
        const orders = (() => { try { return JSON.parse(localStorage.getItem('equitrack_orders')) || []; } catch { return []; } })();
        const mine = session ? orders.filter(o => o.user === session.username) : orders;
        if (mine.length === 0) {
            ordersBody.innerHTML = '<tr><td colspan="4">Belum ada transaksi</td></tr>';
        } else {
            ordersBody.innerHTML = '';
            mine.forEach(o => {
                const items = o.items.map(i => `${i.id} x ${i.qty}`).join(', ');
                const tr = document.createElement('tr');
                tr.innerHTML = `<td>${o.id}</td><td>${o.date}</td><td>Rp ${new Intl.NumberFormat('id-ID').format(o.total)}</td><td>${items}</td>`;
                ordersBody.appendChild(tr);
            });
        }
    }
});
