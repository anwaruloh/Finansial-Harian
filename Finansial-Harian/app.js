// Inisialisasi Supabase
const SUPABASE_URL = "https://lyyeajurhencpyhmpqjc.supabase.co";
const SUPABASE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx5eWVhanVyaGVuY3B5aG1wcWpjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcxMTQ4MTUsImV4cCI6MjEwMjY5MDgxNX0.w2-eIQ_gVhyFkkWgG6WK2qBy6-3g8R2rAm9ynlKoXRI"; // Masukkan key anon kamu

const _supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// DOM Elements
const form = document.getElementById("transaction-form");
const balanceEl = document.getElementById("total-balance");
const incomeEl = document.getElementById("total-income");
const expenseEl = document.getElementById("total-expense");
const listEl = document.getElementById("transaction-list");
const submitBtn = document.getElementById("submit-btn");

const categoryWrapper = document.getElementById("category-wrapper");
const moodWrapper = document.getElementById("mood-wrapper");
const categoryInput = document.getElementById("category");

// Format Rupiah
const formatRupiah = (number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(number);
};

// Mengatur Input Form yang Muncul Berdasarkan Tipe
const typeInputs = document.querySelectorAll('input[name="type"]');
typeInputs.forEach((input) => {
  input.addEventListener("change", (e) => {
    const selectedType = e.target.value;

    if (selectedType === "allowance") {
      // Bekal Sekolah: Sembunyikan Kategori & Mood
      categoryWrapper.classList.add("hidden");
      moodWrapper.classList.add("hidden");
      categoryInput.removeAttribute("required");
    } else if (selectedType === "income") {
      // Buruh Kerja: Tampilkan Kategori, Sembunyikan Mood
      categoryWrapper.classList.remove("hidden");
      moodWrapper.classList.add("hidden");
      categoryInput.setAttribute("required", "true");
    } else if (selectedType === "expense") {
      // Pengeluaran: Tampilkan Kategori & Mood
      categoryWrapper.classList.remove("hidden");
      moodWrapper.classList.remove("hidden");
      categoryInput.setAttribute("required", "true");
    }
  });
});

// Ambil Data dari Supabase
async function fetchTransactions() {
  const { data, error } = await _supabase
    .from("transactions")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching:", error);
    listEl.innerHTML = `<p class="text-xs text-rose-400 text-center">Gagal memuat data.</p>`;
    return;
  }

  renderUI(data);
}

// Render Tampilan UI
function renderUI(transactions) {
  let workIncome = 0;
  let totalAllowance = 0;
  let totalExpense = 0;

  listEl.innerHTML = "";

  if (!transactions || transactions.length === 0) {
    listEl.innerHTML = `<p class="text-xs text-slate-500 text-center">Belum ada transaksi.</p>`;
    balanceEl.textContent = formatRupiah(0);
    incomeEl.textContent = formatRupiah(0);
    expenseEl.textContent = formatRupiah(0);
    return;
  }

  transactions.forEach((item) => {
    const amount = Number(item.amount);

    if (item.type === "income") workIncome += amount;
    else if (item.type === "allowance") totalAllowance += amount;
    else if (item.type === "expense") totalExpense += amount;

    // BADGE TIPE
    let typeBadge = "";
    if (item.type === "income") {
      typeBadge = `<span class="text-[10px] px-2 py-0.5 rounded bg-blue-900/50 text-blue-300 border border-blue-700">Buruh Kerja</span>`;
    } else if (item.type === "allowance") {
      typeBadge = `<span class="text-[10px] px-2 py-0.5 rounded bg-amber-900/50 text-amber-300 border border-amber-700">Bekal</span>`;
    } else {
      typeBadge = `<span class="text-[10px] px-2 py-0.5 rounded bg-rose-900/50 text-rose-300 border border-rose-700">Pengeluaran</span>`;
    }

    // TAMPILAN INFORMASI BERBEDASARKAN TIPE
    let detailContent = "";

    if (item.type === "allowance") {
      // Bekal Sekolah: Hanya Tampilkan Catatan
      detailContent = `<p class="font-medium text-sm text-slate-200">${item.note || "Uang Saku"}</p>`;
    } else if (item.type === "income") {
      // Buruh Kerja: Tampilkan Kategori & Catatan
      detailContent = `
        <p class="font-medium text-sm text-slate-200">${item.category}</p>
        <p class="text-xs text-slate-400">${item.note || "-"}</p>
      `;
    } else {
      // Pengeluaran: Tampilkan Kategori, Mood, & Catatan
      let moodBadge = "";
      if (item.mood) {
        const moodColors = {
          healing: "bg-purple-900/50 text-purple-300 border-purple-700",
          impulsif: "bg-rose-900/50 text-rose-300 border-rose-700",
          pelit: "bg-amber-900/50 text-amber-300 border-amber-700",
          pokok: "bg-slate-700 text-slate-300 border-slate-600",
        };
        moodBadge = `<span class="text-[10px] px-2 py-0.5 rounded border ${moodColors[item.mood] || ""}">${item.mood}</span>`;
      }
      detailContent = `
        <div class="flex items-center gap-2">
          <p class="font-medium text-sm text-slate-200">${item.category}</p>
          ${moodBadge}
        </div>
        <p class="text-xs text-slate-400">${item.note || "-"}</p>
      `;
    }

    // Single Row Item
    const el = document.createElement("div");
    el.className =
      "flex justify-between items-center p-3 bg-slate-900 rounded-lg border border-slate-700/50";
    el.innerHTML = `
      <div>
        <div class="mb-1">${typeBadge}</div>
        ${detailContent}
      </div>
      <div class="text-right">
        <p class="font-bold text-sm ${item.type === "expense" ? "text-rose-400" : "text-emerald-400"}">
          ${item.type === "expense" ? "-" : "+"}${formatRupiah(amount)}
        </p>
        <button onclick="deleteTransaction('${item.id}')" class="text-[10px] text-slate-500 hover:text-rose-400 transition">Hapus</button>
      </div>
    `;
    listEl.appendChild(el);
  });

  // Saldo Total = (Bekal + Buruh Kerja) - Pengeluaran
  const netBalance = totalAllowance + workIncome - totalExpense;

  balanceEl.textContent = formatRupiah(netBalance);
  incomeEl.textContent = formatRupiah(workIncome);
  expenseEl.textContent = formatRupiah(totalExpense);
}

// Simpan Transaksi
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  submitBtn.disabled = true;
  submitBtn.textContent = "Menyimpan...";

  const type = document.querySelector('input[name="type"]:checked').value;
  const amount = document.getElementById("amount").value;
  const note = document.getElementById("note").value;

  // Jika Bekal Sekolah, kategorinya diisi default "Bekal Sekolah"
  const category =
    type === "allowance"
      ? "Bekal Sekolah"
      : document.getElementById("category").value;
  const mood =
    type === "expense" ? document.getElementById("mood").value : null;

  const { error } = await _supabase
    .from("transactions")
    .insert([{ type, amount, category, mood, note }]);

  submitBtn.disabled = false;
  submitBtn.textContent = "Simpan Transaksi";

  if (error) {
    alert("Gagal menyimpan transaksi!");
    console.error(error);
  } else {
    form.reset();
    // Reset kembali ke default (Bekal Sekolah)
    document.querySelector('input[value="allowance"]').checked = true;
    categoryWrapper.classList.add("hidden");
    moodWrapper.classList.add("hidden");
    fetchTransactions();
  }
});

// Hapus Transaksi
async function deleteTransaction(id) {
  if (confirm("Yakin mau hapus transaksi ini?")) {
    const { error } = await _supabase
      .from("transactions")
      .delete()
      .eq("id", id);
    if (!error) fetchTransactions();
  }
}

// Initial Load
fetchTransactions();


// ==================== HANYA DIJALANKAN DI SAVINGS.HTML ====================
if (document.getElementById('savings-chips')) {
  const chipsContainer = document.getElementById('savings-chips');
  
  const titleEl = document.getElementById('detail-title');
  const createdDateEl = document.getElementById('detail-created-date');
  const currentAmountEl = document.getElementById('detail-current-amount');
  const targetAmountEl = document.getElementById('detail-target-amount');
  const progressBarEl = document.getElementById('detail-progress-bar');
  const percentageTextEl = document.getElementById('detail-percentage-text');
  const remainingTextEl = document.getElementById('detail-remaining-text');
  
  const btnAddMoney = document.getElementById('btn-add-money');
  const btnDeleteSaving = document.getElementById('btn-delete-saving');

  let allSavingsData = [];
  let currentSelectedId = null;

  // 1. Ambil Semua Data Tabungan dari Supabase
  async function fetchSavings() {
    try {
      const { data, error } = await _supabase
        .from('savings')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error("Gagal mengambil data savings:", error);
        return;
      }

      allSavingsData = data || [];
      renderChips();
    } catch (err) {
      console.error("Error Fetching Data:", err);
    }
  }

  // 2. Tampilkan Pilihan Target (Chips/Tombol di Atas)
  function renderChips() {
    chipsContainer.innerHTML = '';

    if (allSavingsData.length === 0) {
      chipsContainer.innerHTML = `<p class="text-xs text-slate-500">Belum ada target tabungan. Yuk buat target baru!</p>`;
      resetDetailUI();
      return;
    }

    // Jika belum ada yang dipilih, pilih item paling atas (terbaru)
    if (!currentSelectedId || !allSavingsData.find(s => s.id === currentSelectedId)) {
      currentSelectedId = allSavingsData[0].id;
    }

    allSavingsData.forEach((item) => {
      const isSelected = item.id === currentSelectedId;
      const chip = document.createElement('button');
      chip.className = `px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition border ${
        isSelected 
          ? 'bg-emerald-600 text-white border-emerald-500 shadow-lg shadow-emerald-950' 
          : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-800'
      }`;
      chip.textContent = item.title;
      chip.onclick = () => {
        currentSelectedId = item.id;
        renderChips();
      };
      chipsContainer.appendChild(chip);
    });

    loadSelectedSaving();
  }

  // 3. Tampilkan Detail Target yang Sedang Dipilih
  function loadSelectedSaving() {
    const item = allSavingsData.find(s => s.id === currentSelectedId);
    if (!item) {
      resetDetailUI();
      return;
    }

    const current = Number(item.current_amount || 0);
    const target = Number(item.target_amount || 0);
    const remaining = Math.max(0, target - current);
    const percentage = target > 0 ? Math.min(Math.round((current / target) * 100), 100) : 0;

    // Format Tanggal
    let formattedDate = 'Hari ini';
    if (item.created_date) {
      const d = new Date(item.created_date);
      formattedDate = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    }

    // Render Data ke Elemen HTML
    if (titleEl) titleEl.textContent = item.title;
    if (createdDateEl) createdDateEl.textContent = `Dibuat: ${formattedDate}`;
    if (currentAmountEl) currentAmountEl.textContent = formatRupiah(current);
    if (targetAmountEl) targetAmountEl.textContent = formatRupiah(target);
    if (progressBarEl) progressBarEl.style.width = `${percentage}%`;
    if (percentageTextEl) percentageTextEl.textContent = `${percentage}% Terisi`;
    if (remainingTextEl) remainingTextEl.textContent = `Sisa ${formatRupiah(remaining)} lagi`;

    // Pasang Aksi Tombol
    if (btnAddMoney) btnAddMoney.onclick = () => addSavingMoney(item.id, current);
    if (btnDeleteSaving) btnDeleteSaving.onclick = () => deleteSaving(item.id);
  }

  function resetDetailUI() {
    if (titleEl) titleEl.textContent = 'Belum Ada Target';
    if (createdDateEl) createdDateEl.textContent = 'Dibuat: -';
    if (currentAmountEl) currentAmountEl.textContent = formatRupiah(0);
    if (targetAmountEl) targetAmountEl.textContent = formatRupiah(0);
    if (progressBarEl) progressBarEl.style.width = '0%';
    if (percentageTextEl) percentageTextEl.textContent = '0% Terisi';
    if (remainingTextEl) remainingTextEl.textContent = 'Sisa Rp 0 lagi';
  }

  // 4. Tambah Setoran Uang
  async function addSavingMoney(id, currentAmount) {
    const amount = prompt('Masukkan nominal yang mau disetorkan (Rp):');
    if (!amount || isNaN(amount) || Number(amount) <= 0) return;

    const { error } = await _supabase.from('savings')
      .update({ current_amount: currentAmount + Number(amount) })
      .eq('id', id);

    if (!error) fetchSavings();
    else alert('Gagal menambah setoran tabungan.');
  }

  // 5. Hapus Target
  async function deleteSaving(id) {
    if (confirm('Apakah kamu yakin mau menghapus target tabungan ini?')) {
      const { error } = await _supabase.from('savings').delete().eq('id', id);
      if (!error) {
        currentSelectedId = null;
        fetchSavings();
      } else {
        alert('Gagal menghapus target.');
      }
    }
  }

  // Jalankan pengambilan data saat halaman dibuka
  fetchSavings();
}

// ==================== HANYA DIJALANKAN DI CREATE-TARGET.HTML ====================
if (document.getElementById('create-target-form')) {
  const createForm = document.getElementById('create-target-form');
  const dateInput = document.getElementById('target-date');
  const submitBtn = document.getElementById('btn-submit-target');

  // Set default nilai tanggal dengan hari ini (YYYY-MM-DD)
  if (dateInput) {
    dateInput.value = new Date().toISOString().split('T')[0];
  }

  createForm.addEventListener('submit', async (e) => {
    e.preventDefault(); // Mencegah reload halaman bawaan browser

    const title = document.getElementById('target-title').value;
    const target_amount = document.getElementById('target-amount').value;
    const created_date = dateInput.value;

    // Indikator Loading
    submitBtn.disabled = true;
    submitBtn.textContent = 'Menyimpan...';

    try {
      const { data, error } = await _supabase.from('savings').insert([
        { 
          title: title, 
          target_amount: Number(target_amount), 
          created_date: created_date,
          current_amount: 0 
        }
      ]).select();

      if (error) {
        throw error;
      }

      // Jika berhasil, pindah ke halaman savings
      window.location.href = 'savings.html';

    } catch (err) {
      console.error("Detail Error Supabase:", err);
      alert("Gagal Menyimpan Target!\n\nPenyebab: " + err.message);
      
      // Kembalikan tombol ke keadaan semula jika gagal
      submitBtn.disabled = false;
      submitBtn.textContent = 'Simpan Target';
    }
  });
}