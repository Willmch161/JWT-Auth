let accessToken = '';
let refreshToken = '';

function setMsg(text, isError = false) {
    const el = document.getElementById('msg');
    if (!el) return;
    el.textContent = text || '';
    el.style.color = isError ? 'crimson' : '#333';
}

async function register() {
    try {
        const res = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: ruser.value,
                password: rpass.value,
                role: radmincode && radmincode.value ? 'admin' : 'user',
                adminCode: radmincode && radmincode.value ? radmincode.value : undefined
            })
        });
        const data = await res.json();
        if (!res.ok) return setMsg(data.message || 'Gagal register', true);
        setMsg('Register berhasil — silakan login');
    } catch (err) {
        setMsg('Error jaringan', true);
    }
}

async function login() {
    try {
        const res = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: luser.value,
                password: lpass.value
            })
        });

        const data = await res.json();
        if (!res.ok) return setMsg(data.message || 'Login gagal', true);

        accessToken = data.accessToken;
        refreshToken = data.refreshToken;

        localStorage.setItem('access', accessToken);
        localStorage.setItem('refresh', refreshToken);

        location.href = '/dashboard.html';
    } catch (err) {
        setMsg('Error jaringan', true);
    }
}

async function authFetch(url, options = {}) {
    options.headers = {
        ...options.headers,
        Authorization: `Bearer ${localStorage.getItem('access')}`
    };

    let res = await fetch(url, options);

    if (res.status === 403) {
        const r = await fetch('/api/refresh', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                refreshToken: localStorage.getItem('refresh')
            })
        });

        const data = await r.json();
        if (!r.ok) {
            // refresh failed — force logout
            localStorage.removeItem('access');
            localStorage.removeItem('refresh');
            location.href = '/';
            throw new Error('Refresh failed');
        }

        localStorage.setItem('access', data.accessToken);

        options.headers.Authorization = `Bearer ${data.accessToken}`;

        res = await fetch(url, options);
    }

    return res;
}

async function loadDashboard() {
    try {
        const p = await authFetch('/api/profile');
        if (!p.ok) return location.href = '/';
        const profile = await p.json();
        const s = document.getElementById('saldo');
        if (s) s.innerText = `Saldo: Rp ${profile.saldo}`;
        const info = document.getElementById('userInfo');
        if (info) info.innerText = `${profile.username} · ${profile.role}`;

        const t = await authFetch('/api/tokens');
        const tokens = await t.json();
        const tokenList = document.getElementById('tokenList');
        if (tokenList) {
            tokenList.innerHTML = tokens
                .map(t => `<option value="${t.id}">${t.nominal} - Rp ${t.harga}</option>`)
                .join('');
        }

        // if admin, load admin panel
        if (profile.role === 'admin') await loadAdminData();
    } catch (err) {
        console.error(err);
    }
}

async function buy() {
    try {
        const tokenList = document.getElementById('tokenList');
        const res = await authFetch('/api/buy', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tokenId: tokenList.value })
        });

        const data = await res.json();
        document.getElementById('out').textContent = JSON.stringify(data, null, 2);
        if (res.ok) {
            const s = document.getElementById('saldo');
            if (s) s.innerText = `Saldo: Rp ${data.saldo}`;
        }
    } catch (err) {
        console.error(err);
    }
}

async function logout() {
    try {
        await authFetch('/api/logout', { method: 'POST' });
    } catch (e) {}
    localStorage.removeItem('access');
    localStorage.removeItem('refresh');
    location.href = '/';
}

if (location.pathname.includes('dashboard')) {
    loadDashboard();
}

async function loadAdminData() {
    try {
        const r1 = await authFetch('/api/admin/users');
        const users = await r1.json();
        const usersTable = document.getElementById('usersTable');
        if (usersTable) {
            usersTable.innerHTML = `<tr><th>ID</th><th>Username</th><th>Role</th><th>Saldo</th></tr>` +
                users.map(u => `<tr><td>${u.id}</td><td>${u.username}</td><td>${u.role}</td><td>Rp ${u.saldo}</td></tr>`).join('');
        }

        const r2 = await authFetch('/api/admin/transactions');
        const tx = await r2.json();
        const txTable = document.getElementById('txTable');
        if (txTable) {
            txTable.innerHTML = `<tr><th>UserId</th><th>Nominal</th><th>Harga</th><th>Kode</th><th>At</th></tr>` +
                tx.map(t => `<tr><td>${t.userId}</td><td>${t.nominal}</td><td>Rp ${t.harga}</td><td>${t.kode}</td><td>${new Date(t.at).toLocaleString()}</td></tr>`).join('');
        }

        document.getElementById('adminPanel').style.display = 'block';
    } catch (e) {
        console.error(e);
    }
}

async function adminTopUp() {
    try {
        const id = document.getElementById('topUserId').value;
        const amt = document.getElementById('topAmount').value;
        const res = await authFetch('/api/admin/topup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: id, amount: amt })
        });
        const data = await res.json();
        document.getElementById('out').textContent = JSON.stringify(data, null, 2);
        if (res.ok) loadAdminData();
    } catch (e) {
        console.error(e);
    }
}