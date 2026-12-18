const el = (id) => document.getElementById(id);

let supabasePromise = null;
let citizenRegisterMode = false;


async function getSupabaseClient() {
    if (window.supabase) return window.supabase;

    if (!supabasePromise) {
        supabasePromise = import('./supabase-client.js')
            .then((module) => {
                const client = module.supabase || window.supabase;

                if (!client) {
                    throw new Error(
                        'Supabase belum terhubung. Periksa supabase-client.js.'
                    );
                }

                window.supabase = client;
                return client;
            })
            .catch((error) => {
                supabasePromise = null;
                throw error;
            });
    }

    return supabasePromise;
}

function showAuthError(sectionId, message) {
    const section = el(sectionId);
    const form = section?.querySelector('form');

    if (!form) {
        alert(message);
        return;
    }

    let box = form.querySelector('.auth-error');

    if (!box) {
        box = document.createElement('p');
        box.className = 'auth-error';
        box.setAttribute('role', 'alert');

        const button = form.querySelector('.btn-submit');

        if (button) {
            button.before(box);
        } else {
            form.appendChild(box);
        }
    }

    box.textContent = message;
}

function setFieldError(errId, msg) {
    const node = el(errId);
    if (node) node.textContent = msg || '';
}

function clearAuthError(sectionId) {
    const section = el(sectionId);
    if (!section) return;
    const box = section.querySelector('.auth-error');
    if (box) box.remove();
    const summaryId = sectionId === 'citizenSection' ? 'citizenErrorSummary' : 'officerErrorSummary';
    const summary = el(summaryId);
    if (summary) {
        summary.hidden = true;
        summary.textContent = '';
    }
    section.querySelectorAll('.field-error').forEach((n) => { n.textContent = ''; });
}

function showValidationSummary(sectionId, issues) {
    const summaryId = sectionId === 'citizenSection' ? 'citizenErrorSummary' : 'officerErrorSummary';
    const summary = el(summaryId);
    if (summary && issues.length) {
        summary.textContent = 'Periksa kembali isian berikut: ' + issues.map((i) => i.message).join(' ');
        summary.hidden = false;
    }
    issues.forEach((i) => setFieldError(i.errId, i.message));
    if (issues[0]?.fieldId) {
        el(issues[0].fieldId)?.focus();
    }
}

function setLoginButtonLoading(
    sectionId,
    loading,
    label = 'Sedang masuk'
) {
    const button = el(sectionId)?.querySelector('.btn-submit');

    if (!button) return;

    if (loading) {
        if (button.getAttribute('aria-busy') !== 'true') {
            button.dataset.originalText = button.textContent;
        }
        button.setAttribute('aria-busy', 'true');
        button.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span> ${label}`;
    } else {
        button.setAttribute('aria-busy', 'false');
        button.textContent = button.dataset.originalText || 'Masuk';
        delete button.dataset.originalText;
    }
}

function normalizeText(value) {
    return String(value || '')
        .trim()
        .replace(/\s+/g, ' ')
        .toLowerCase();
}


function setCitizenMode(registerMode) {
    citizenRegisterMode = registerMode;

    const nameInput = el('citizenName');
    const nikInput = el('citizenNik');
    const emailInput = el('citizenEmail');
    const passwordInput = el('citizenPassword');

    const nameGroup = nameInput?.closest('.form-group');
    const nikGroup = nikInput?.closest('.form-group');

    const title = el('citizenSection')?.querySelector('h3');
    const subtitle = el('citizenSection')?.querySelector('.sub');
    const submitButton = el('citizenSection')?.querySelector('.btn-submit');
    const toggleButton = el('citizenModeToggle');
    const toggleText = el('citizenSection')?.querySelector('.demo-bar span');

    if (nameGroup) {
        nameGroup.style.display = registerMode ? '' : 'none';
    }

    if (nikGroup) {
        nikGroup.style.display = registerMode ? '' : 'none';
    }

    if (nameInput) nameInput.required = registerMode;
    if (nikInput) nikInput.required = registerMode;
    if (emailInput) emailInput.required = true;

    if (passwordInput) {
        passwordInput.required = true;
        passwordInput.autocomplete = registerMode
            ? 'new-password'
            : 'current-password';
    }

    if (title) {
        title.textContent = registerMode
            ? 'Daftar akun warga'
            : 'Akun warga';
    }

    if (subtitle) {
        subtitle.textContent = registerMode
            ? 'Buat akun menggunakan email, kata sandi, nama lengkap, dan NIK.'
            : 'Masukkan email dan kata sandi Anda untuk membuka portal warga.';
    }

    if (submitButton) {
        submitButton.textContent = registerMode
            ? 'Buat akun'
            : 'Masuk';
    }

    if (toggleButton) {
        toggleButton.textContent = registerMode
            ? 'Masuk'
            : 'Daftar akun';
    }

    if (toggleText) {
        toggleText.textContent = registerMode
            ? 'Sudah punya akun?'
            : 'Belum punya akun?';
    }

    clearAuthError('citizenSection');
}

function toggleCitizenMode() {
    setCitizenMode(!citizenRegisterMode);
}



async function getCitizenProfile(sb, user) {
    const { data: profile, error } = await sb
        .from('profiles')
        .select('id, full_name, nik, role')
        .eq('id', user.id)
        .maybeSingle();

    if (error) {
        throw new Error(
            'Gagal membaca profil warga: ' + error.message
        );
    }

    if (profile) {
        if (profile.role !== 'citizen') {
            throw new Error(
                'Akun ini bukan akun warga. Gunakan akun warga untuk masuk.'
            );
        }

        return profile;
    }

    const metadata = user.user_metadata || {};

    const fullName = metadata.full_name || '';
    const nik = metadata.nik || '';

    if (!fullName || !nik) {
        throw new Error(
            'Profil warga belum tersedia. Periksa trigger pembuatan profil di Supabase.'
        );
    }

    const { data: newProfile, error: insertError } = await sb
        .from('profiles')
        .insert({
            id: user.id,
            full_name: fullName,
            nik: nik,
            role: 'citizen'
        })
        .select('id, full_name, nik, role')
        .single();

    if (insertError) {
        throw new Error(
            'Profil warga gagal dibuat: ' + insertError.message
        );
    }

    return newProfile;
}



async function handleCitizenLogin(event) {
    event.preventDefault();
    const submitBtn = el('citizenSection')?.querySelector('.btn-submit');
    if (submitBtn?.getAttribute('aria-busy') === 'true') return;
    clearAuthError('citizenSection');

    const email = (el('citizenEmail')?.value || '')
        .trim()
        .toLowerCase();

    const password = el('citizenPassword')?.value || '';

    const name = (el('citizenName')?.value || '')
        .trim()
        .replace(/\s+/g, ' ');

    const nik = (el('citizenNik')?.value || '')
        .replace(/\D/g, '');

    const issues = [];
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        issues.push({ fieldId: 'citizenEmail', errId: 'errCitizenEmail', message: 'Masukkan alamat email yang benar.' });
    }
    if (citizenRegisterMode) {
        if (name.length < 3) {
            issues.push({ fieldId: 'citizenName', errId: 'errCitizenName', message: 'Nama lengkap minimal 3 huruf.' });
        }
        if (nik.length !== 16) {
            issues.push({ fieldId: 'citizenNik', errId: 'errCitizenNik', message: 'NIK harus 16 digit. Periksa kembali angka di KTP.' });
        }
    }
    if (!password) {
        issues.push({ fieldId: 'citizenPassword', errId: 'errCitizenPassword', message: 'Kata sandi wajib diisi.' });
    } else if (password.length < 6) {
        issues.push({ fieldId: 'citizenPassword', errId: 'errCitizenPassword', message: 'Kata sandi minimal 6 karakter.' });
    }

    if (issues.length) {
        showValidationSummary('citizenSection', issues);
        return;
    }

    setLoginButtonLoading(
        'citizenSection',
        true,
        citizenRegisterMode ? 'Membuat akun' : 'Sedang masuk'
    );

    let sb = null;
    let signedIn = false;

    try {
        sb = await getSupabaseClient();

        if (citizenRegisterMode) {
            await sb.auth.signOut();

            const { data, error } = await sb.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name: name,
                        nik,
                        role: 'citizen'
                    }
                }
            });

            if (error) {
                throw new Error(error.message);
            }

            if (!data?.user) {
                throw new Error(
                    'Pendaftaran belum berhasil. Silakan coba lagi.'
                );
            }

            if (!data.session) {
                alert(
                    'Pendaftaran berhasil. Silakan cek email untuk melakukan konfirmasi, lalu masuk menggunakan email dan kata sandi.'
                );

                setCitizenMode(false);
                return;
            }

            signedIn = true;

            const profile = await getCitizenProfile(sb, data.user);

            sessionStorage.clear();

            sessionStorage.setItem(
                'namaUser',
                profile.full_name || name
            );

            sessionStorage.setItem(
                'nikUser',
                profile.nik || nik
            );

            sessionStorage.setItem('roleUser', 'warga');

            window.location.href = 'warga.html';
            return;
        }

        const { data, error } = await sb.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            const pwInput = el('citizenPassword');
            if (pwInput) {
                pwInput.value = '';
                pwInput.focus();
            }
            throw new Error(
                'Email atau kata sandi tidak cocok. Periksa lagi, atau pakai Lupa kata sandi.'
            );
        }

        signedIn = true;

        if (!data?.user?.id) {
            throw new Error('Data akun tidak ditemukan.');
        }

        const profile = await getCitizenProfile(sb, data.user);

        sessionStorage.clear();

        sessionStorage.setItem(
            'namaUser',
            profile.full_name || data.user.email || 'Warga'
        );

        sessionStorage.setItem('nikUser', profile.nik || '');
        sessionStorage.setItem('roleUser', 'warga');

        window.location.href = 'warga.html';

    } catch (error) {
        console.error('Login/pendaftaran warga gagal:', error);

        if (signedIn && sb) {
            await sb.auth.signOut().catch(() => {});
        }

        sessionStorage.clear();

        showAuthError(
            'citizenSection',
            error.message || 'Proses login warga gagal.'
        );

    } finally {
        setLoginButtonLoading('citizenSection', false);
    }
}



async function handleOfficerLogin(event) {
    event.preventDefault();
    const submitBtn = el('officerSection')?.querySelector('.btn-submit');
    if (submitBtn?.getAttribute('aria-busy') === 'true') return;
    clearAuthError('officerSection');

    const email = (el('officerEmail')?.value || '')
        .trim()
        .toLowerCase();

    const nip = (el('officerNip')?.value || '')
        .trim()
        .toUpperCase();

    const password = el('officerPass')?.value || '';

    const selectedDepartment = (el('officerDept')?.value || '')
        .trim();

    const issues = [];
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        issues.push({ fieldId: 'officerEmail', errId: 'errOfficerEmail', message: 'Masukkan alamat email dinas yang benar.' });
    }
    if (!/^[A-Z0-9._-]{3,40}$/.test(nip)) {
        issues.push({ fieldId: 'officerNip', errId: 'errOfficerNip', message: 'NIP tidak valid. Periksa kembali NIP yang dimasukkan.' });
    }
    if (!password) {
        issues.push({ fieldId: 'officerPass', errId: 'errOfficerPass', message: 'Kata sandi wajib diisi.' });
    }
    if (!selectedDepartment) {
        showAuthError('officerSection', 'Pilih satuan kerja terlebih dahulu.');
        return;
    }

    if (issues.length) {
        showValidationSummary('officerSection', issues);
        return;
    }

    setLoginButtonLoading(
        'officerSection',
        true,
        'Sedang masuk'
    );

    let sb = null;
    let signedIn = false;

    try {
        sb = await getSupabaseClient();

        const { data, error } = await sb.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            const pwInput = el('officerPass');
            if (pwInput) {
                pwInput.value = '';
                pwInput.focus();
            }
            throw new Error(
                'Email atau kata sandi tidak cocok. Periksa lagi, atau pakai Lupa kata sandi.'
            );
        }

        signedIn = true;

        const authUser = data?.user;

        if (!authUser?.id) {
            throw new Error(
                'Data akun tidak ditemukan di Supabase Auth.'
            );
        }

        const { data: profile, error: profileError } = await sb
            .from('profiles')
            .select('id, full_name, role, department, nip')
            .eq('id', authUser.id)
            .maybeSingle();

        if (profileError) {
            throw new Error(
                'Gagal membaca profil admin: ' + profileError.message
            );
        }

        if (!profile) {
            throw new Error(
                'Profil belum terdaftar. Pastikan UUID akun Authentication sama dengan ID pada tabel profiles.'
            );
        }

        const storedNip = String(profile.nip || '')
            .trim()
            .toUpperCase();

        if (storedNip !== nip) {
            throw new Error(
                'NIP tidak cocok dengan akun ini.'
            );
        }

        const storedRole = String(profile.role || '')
            .trim()
            .toLowerCase();

        if (!['admin', 'officer'].includes(storedRole)) {
            throw new Error(
                'Akun ini tidak memiliki hak akses sebagai admin atau petugas.'
            );
        }

        const storedDepartment = String(profile.department || '')
            .trim();

        if (!storedDepartment) {
            throw new Error(
                'Satuan kerja belum diatur pada profil akun.'
            );
        }

        if (
            normalizeText(storedDepartment) !==
            normalizeText(selectedDepartment)
        ) {
            throw new Error(
                'Satuan kerja tidak cocok dengan data profil akun.'
            );
        }

        sessionStorage.clear();

        sessionStorage.setItem(
            'namaUser',
            profile.full_name || authUser.email || 'Petugas'
        );

        sessionStorage.setItem('emailOfficer', authUser.email || email);
        sessionStorage.setItem('nipOfficer', storedNip);
        sessionStorage.setItem('deptOfficer', storedDepartment);
        sessionStorage.setItem('staffRole', storedRole);
        sessionStorage.setItem('roleUser', 'petugas');

        window.location.href = 'admin.html';

    } catch (error) {
        console.error('Login petugas gagal:', error);

        if (signedIn && sb) {
            await sb.auth.signOut().catch(() => {});
        }

        sessionStorage.clear();

        showAuthError(
            'officerSection',
            error.message || 'Login petugas gagal.'
        );

    } finally {
        setLoginButtonLoading('officerSection', false);
    }
}

async function handleForgotPassword() {
    clearAuthError('citizenSection');
    const emailInput = el('citizenEmail');
    const email = (emailInput?.value || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError('errCitizenEmail', 'Masukkan email akun Anda lebih dulu untuk mengatur ulang kata sandi.');
        emailInput?.focus();
        return;
    }
    try {
        const sb = await getSupabaseClient();
        const { error } = await sb.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin + window.location.pathname
        });
        if (error) throw error;
        const summary = el('citizenErrorSummary');
        if (summary) {
            summary.style.borderColor = 'var(--color-success)';
            summary.style.background = 'var(--color-success-bg)';
            summary.style.color = 'var(--color-success)';
            summary.textContent = 'Tautan atur ulang kata sandi telah dikirim ke ' + email + '. Periksa kotak masuk atau folder spam Anda.';
            summary.hidden = false;
        }
    } catch (err) {
        showAuthError('citizenSection', err.message || 'Gagal mengirim tautan atur ulang kata sandi.');
    }
}

function attachAuthBlurValidation() {
    el('citizenEmail')?.addEventListener('blur', () => {
        const v = (el('citizenEmail')?.value || '').trim();
        setFieldError('errCitizenEmail', v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? 'Masukkan alamat email yang benar.' : '');
    });
    el('citizenNik')?.addEventListener('blur', () => {
        if (!citizenRegisterMode) return;
        const digits = (el('citizenNik')?.value || '').replace(/\D/g, '');
        setFieldError('errCitizenNik', digits.length !== 16 ? 'NIK harus 16 digit. Periksa kembali angka di KTP.' : '');
    });
    el('citizenPassword')?.addEventListener('blur', () => {
        const v = el('citizenPassword')?.value || '';
        setFieldError('errCitizenPassword', v && v.length < 6 ? 'Kata sandi minimal 6 karakter.' : '');
    });
}

window.handleCitizenLogin = handleCitizenLogin;
window.handleOfficerLogin = handleOfficerLogin;
window.handleForgotPassword = handleForgotPassword;
window.toggleCitizenMode = toggleCitizenMode;
window.fillDemoOfficer = fillDemoOfficer;

attachAuthBlurValidation();
setCitizenMode(false);
