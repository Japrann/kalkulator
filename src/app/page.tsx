"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  Plus, 
  Trash2, 
  Edit2, 
  Download, 
  Moon, 
  Sun,
  Calculator,
  TrendingUp,
  Coffee,
  BookOpen,
  PenTool,
  Package,
  Printer
} from "lucide-react";

interface Transaction {
  id: string;
  name: string;
  amount: number;
  category: "print" | "jilid" | "alat_tulis" | "snack_minum" | "lainnya";
  note?: string;
  timestamp: string;
}

interface DailyData {
  date: string;
  transactions: Transaction[];
  actualMoney?: number;
}

const categories = [
  { id: "print", name: "Print", icon: Printer, color: "bg-pink-200 text-pink-800" },
  { id: "jilid", name: "Jilid", icon: BookOpen, color: "bg-purple-200 text-purple-800" },
  { id: "alat_tulis", name: "Alat Tulis", icon: PenTool, color: "bg-blue-200 text-blue-800" },
  { id: "snack_minum", name: "Snack / Minum", icon: Coffee, color: "bg-yellow-200 text-yellow-800" },
  { id: "lainnya", name: "Lainnya", icon: Package, color: "bg-green-200 text-green-800" },
];

export default function KantinKasir() {
  const [darkMode, setDarkMode] = useState(false);
  const [dailyData, setDailyData] = useState<DailyData>({ date: new Date().toISOString().split('T')[0], transactions: [] });
  const [formData, setFormData] = useState({
    name: "",
    amount: "",
    category: "print" as Transaction["category"],
    note: ""
  });
  const [actualMoney, setActualMoney] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  useEffect(() => {
    // Load data from localStorage
    const saved = localStorage.getItem("kalkulatorMutiiData");
    const today = new Date().toISOString().split('T')[0];
    
    if (saved) {
      const parsed = JSON.parse(saved);
      // Check if data is from today
      if (parsed.date === today) {
        setDailyData(parsed);
      } else {
        // Reset for new day
        resetDailyData();
      }
    } else {
      // First time using app
      resetDailyData();
    }
  }, []);

  useEffect(() => {
    // Save data to localStorage
    const dataToSave = {
      ...dailyData,
      lastSaved: new Date().toISOString()
    };
    localStorage.setItem("kalkulatorMutiiData", JSON.stringify(dataToSave));
  }, [dailyData]);

  const resetDailyData = () => {
    const today = new Date().toISOString().split('T')[0];
    setDailyData({ 
      date: today, 
      transactions: [] 
    });
    setActualMoney("");
  };

  const totalIncome = dailyData.transactions.reduce((sum, t) => sum + t.amount, 0);
  const transactionCount = dailyData.transactions.length;
  const actualMoneyNum = parseFloat(actualMoney) || 0;
  const difference = actualMoneyNum - totalIncome;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.amount) return;

    const newTransaction: Transaction = {
      id: editingId || Date.now().toString(),
      name: formData.name,
      amount: parseFloat(formData.amount),
      category: formData.category,
      note: formData.note,
      timestamp: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
    };

    if (editingId) {
      setDailyData(prev => ({
        ...prev,
        transactions: prev.transactions.map(t => t.id === editingId ? newTransaction : t)
      }));
      setEditingId(null);
    } else {
      setDailyData(prev => ({
        ...prev,
        transactions: [...prev.transactions, newTransaction]
      }));
    }

    setFormData({ name: "", amount: "", category: "print", note: "" });
  };

  const handleDelete = (id: string) => {
    setDailyData(prev => ({
      ...prev,
      transactions: prev.transactions.filter(t => t.id !== id)
    }));
  };

  const handleEdit = (transaction: Transaction) => {
    setFormData({
      name: transaction.name,
      amount: transaction.amount.toString(),
      category: transaction.category,
      note: transaction.note || ""
    });
    setEditingId(transaction.id);
  };

  const filteredTransactions = filterCategory === "all" 
    ? dailyData.transactions 
    : dailyData.transactions.filter(t => t.category === filterCategory);

  const exportScreenshot = async () => {
    if (isDownloading) return;
    
    try {
      setIsDownloading(true);
      
      const element = document.getElementById("daily-recap");
      if (!element) {
        alert("Tidak bisa menemukan area rekap uang!");
        return;
      }
      
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(element, {
        backgroundColor: darkMode ? "#1e1b4b" : "#fdf2f8",
        scale: 2, // Higher quality
        logging: false
      });
      
      const link = document.createElement("a");
      link.download = `rekap-mutii-${dailyData.date}.png`;
      link.href = canvas.toDataURL("image/png");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Show success message
      alert("✅ Rekap berhasil diunduh!");
      
    } catch (error) {
      console.error("Error exporting screenshot:", error);
      alert("❌ Gagal mengunduh rekap. Coba lagi ya!");
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCompleteDaily = () => {
    if (transactionCount === 0) {
      alert("😊 Belum ada transaksi hari ini, belum bisa selesai ya!");
      return;
    }
    setShowConfirmDialog(true);
  };

  const confirmComplete = () => {
    // Save completed data to archive first
    const completedData = {
      ...dailyData,
      actualMoney: actualMoney,
      completedAt: new Date().toISOString(),
      totalIncome: totalIncome,
      transactionCount: transactionCount
    };
    
    // Save to completed archive
    const archive = JSON.parse(localStorage.getItem("kalkulatorMutiiArchive") || "[]");
    archive.push(completedData);
    localStorage.setItem("kalkulatorMutiiArchive", JSON.stringify(archive));
    
    // Close dialog immediately
    setShowConfirmDialog(false);
    
    // Reset data immediately - no delay!
    resetDailyData();
    
    // Show success message
    alert("🎉 Yey! Hari ini udah selesai! Data tersimpan aman~");
  };

  const cancelComplete = () => {
    setShowConfirmDialog(false);
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${darkMode ? "bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900" : "bg-gradient-to-br from-pink-50 via-rose-50 to-fuchsia-50"}`}>
      <div className="max-w-6xl mx-auto p-4 md:p-6">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-between items-center mb-8"
        >
          <div className="text-center md:text-left">
            <h1 className={`text-3xl md:text-4xl font-bold ${darkMode ? "text-purple-100" : "text-pink-900"} mb-2`}>
              🌸 KALKULATOR MUTII
            </h1>
            <p className={`${darkMode ? "text-purple-200" : "text-pink-700"}`}>
              {new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {transactionCount > 0 && (
              <button
                onClick={handleCompleteDaily}
                className={`px-4 py-2 rounded-full font-medium transition-all transform hover:scale-105 ${
                  darkMode 
                    ? "bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-lg hover:from-pink-700 hover:to-purple-700" 
                    : "bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-lg hover:from-pink-600 hover:to-rose-600"
                }`}
              >
                udaa selesaii?
              </button>
            )}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`p-3 rounded-full ${darkMode ? "bg-purple-800/50 text-yellow-300 backdrop-blur-sm" : "bg-pink-100/80 text-pink-800 backdrop-blur-sm"} shadow-lg transition-all hover:scale-110`}
            >
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </motion.div>

        {/* Dashboard Cards */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8"
        >
          <div className={`p-6 rounded-2xl ${darkMode ? "bg-purple-800/30 backdrop-blur-md border-purple-700/50" : "bg-rose-50/60 backdrop-blur-md border-rose-200/50"} shadow-lg border`}>
            <div className="flex items-center justify-between mb-2">
              <span className={`${darkMode ? "text-purple-200" : "text-pink-700"}`}>Pemasukan Hari Ini</span>
              <TrendingUp className="text-green-500" size={20} />
            </div>
            <p className={`text-2xl font-bold ${darkMode ? "text-purple-100" : "text-purple-900"}`}>
              Rp {totalIncome.toLocaleString("id-ID")}
            </p>
          </div>
          
          <div className={`p-6 rounded-2xl ${darkMode ? "bg-purple-800/30 backdrop-blur-md border-purple-700/50" : "bg-rose-50/60 backdrop-blur-md border-rose-200/50"} shadow-lg border`}>
            <div className="flex items-center justify-between mb-2">
              <span className={`${darkMode ? "text-purple-200" : "text-pink-700"}`}>Jumlah Transaksi</span>
              <Calculator className="text-blue-500" size={20} />
            </div>
            <p className={`text-2xl font-bold ${darkMode ? "text-purple-100" : "text-purple-900"}`}>
              {transactionCount} transaksi
            </p>
          </div>
          
          <div className={`p-6 rounded-2xl ${darkMode ? "bg-purple-800/30 backdrop-blur-md border-purple-700/50" : "bg-rose-50/60 backdrop-blur-md border-rose-200/50"} shadow-lg border`}>
            <div className="flex items-center justify-between mb-2">
              <span className={`${darkMode ? "text-purple-200" : "text-pink-700"}`}>Status Uang</span>
              <div className={`w-3 h-3 rounded-full ${difference === 0 ? "bg-green-500" : difference > 0 ? "bg-yellow-500" : "bg-red-500"}`} />
            </div>
            <p className={`text-sm font-medium ${darkMode ? "text-purple-100" : "text-pink-900"}`}>
              {difference === 0 ? "yay, uangnya pas hari ini ✨" : 
               difference > 0 ? `ada uang lebih Rp ${difference.toLocaleString("id-ID")}` :
               `coba cek transaksi atau kembalian tadi :(`}
            </p>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Form */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className={`p-6 rounded-2xl ${darkMode ? "bg-purple-800/30 backdrop-blur-md border-purple-700/50" : "bg-teal-50/60 backdrop-blur-md border-teal-200/50"} shadow-lg border`}
          >
            <h2 className={`text-xl font-bold mb-4 ${darkMode ? "text-purple-100" : "text-pink-900"}`}>
              {editingId ? "Edit Transaksi" : "Input Transaksi Cepat"}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="text"
                placeholder="Nama transaksi"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className={`w-full p-3 rounded-xl border ${darkMode ? "bg-purple-900/50 border-purple-700/50 text-purple-100 placeholder-purple-300" : "bg-rose-100/60 border-rose-200/60 text-purple-900 placeholder-purple-500"} focus:outline-none focus:ring-2 focus:ring-purple-400 backdrop-blur-sm`}
                required
              />
              
              <input
                type="number"
                placeholder="Nominal (Rp)"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className={`w-full p-3 rounded-xl border ${darkMode ? "bg-purple-900/50 border-purple-700/50 text-purple-100 placeholder-purple-300" : "bg-rose-100/60 border-rose-200/60 text-purple-900 placeholder-purple-500"} focus:outline-none focus:ring-2 focus:ring-purple-400 backdrop-blur-sm`}
                required
              />
              
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as Transaction["category"] })}
                className={`w-full p-3 rounded-xl border ${darkMode ? "bg-purple-900/50 border-purple-700/50 text-purple-100" : "bg-teal-100/60 border-teal-200/60 text-teal-900"} focus:outline-none focus:ring-2 focus:ring-teal-400 backdrop-blur-sm`}
              >
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
              
              <input
                type="text"
                placeholder="Catatan (opsional)"
                value={formData.note}
                onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                className={`w-full p-3 rounded-xl border ${darkMode ? "bg-purple-900/50 border-purple-700/50 text-purple-100 placeholder-purple-300" : "bg-rose-100/60 border-rose-200/60 text-purple-900 placeholder-purple-500"} focus:outline-none focus:ring-2 focus:ring-purple-400 backdrop-blur-sm`}
              />
              
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 text-white p-3 rounded-xl font-medium hover:from-purple-600 hover:to-pink-600 transition-all transform hover:scale-105 flex items-center justify-center gap-2"
                >
                  <Plus size={20} />
                  {editingId ? "Update" : "Tambah"}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setFormData({ name: "", amount: "", category: "print", note: "" });
                    }}
                    className="px-4 bg-gray-500 text-white rounded-xl hover:bg-gray-600 transition-all"
                  >
                    Batal
                  </button>
                )}
              </div>
            </form>
          </motion.div>

          {/* Money Recap */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            id="daily-recap"
            className={`p-6 rounded-2xl ${darkMode ? "bg-purple-800/30 backdrop-blur-md border-purple-700/50" : "bg-teal-50/60 backdrop-blur-md border-teal-200/50"} shadow-lg border`}
          >
            <div className="flex justify-between items-center mb-4">
              <h2 className={`text-xl font-bold ${darkMode ? "text-purple-100" : "text-pink-900"}`}>Rekap Uang</h2>
              <button
                onClick={exportScreenshot}
                disabled={isDownloading}
                className={`p-2 rounded-lg transition-all ${
                  isDownloading 
                    ? "bg-gray-400 text-gray-200 cursor-not-allowed" 
                    : "bg-blue-500 text-white hover:bg-blue-600"
                }`}
              >
                {isDownloading ? (
                  <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                ) : (
                  <Download size={16} />
                )}
              </button>
            </div>
            
            <div className="space-y-4">
              <div className={`p-4 rounded-xl ${darkMode ? "bg-purple-900/40" : "bg-pink-50/60"}`}>
                <p className={`text-sm ${darkMode ? "text-purple-200" : "text-pink-700"} mb-1`}>Total Catatan</p>
                <p className={`text-2xl font-bold ${darkMode ? "text-purple-100" : "text-purple-900"}`}>
                  Rp {totalIncome.toLocaleString("id-ID")}
                </p>
              </div>
              
              <div>
                <label className={`block text-sm ${darkMode ? "text-purple-200" : "text-pink-700"} mb-2`}>
                  Uang asli di laci
                </label>
                <input
                  type="number"
                  placeholder="Masukkan jumlah uang fisik"
                  value={actualMoney}
                  onChange={(e) => setActualMoney(e.target.value)}
                  className={`w-full p-3 rounded-xl border ${darkMode ? "bg-purple-900/50 border-purple-700/50 text-purple-100 placeholder-purple-300" : "bg-pink-100/60 border-pink-200/60 text-pink-900 placeholder-pink-500"} focus:outline-none focus:ring-2 focus:ring-pink-400 backdrop-blur-sm`}
                />
              </div>
              
              <div className={`p-4 rounded-xl ${difference === 0 ? (darkMode ? "bg-green-900/30 border-green-700/50" : "bg-emerald-50/70 border-emerald-200/50") : difference > 0 ? (darkMode ? "bg-yellow-900/30 border-yellow-700/50" : "bg-amber-50/70 border-amber-200/50") : (darkMode ? "bg-red-900/30 border-red-700/50" : "bg-rose-50/70 border-rose-200/50")} border`}>
                <p className={`text-sm ${darkMode ? "text-purple-200" : "text-pink-700"} mb-1`}>Selisih</p>
                <p className={`text-2xl font-bold ${darkMode ? "text-purple-100" : "text-purple-900"}`}>
                  Rp {Math.abs(difference).toLocaleString("id-ID")}
                </p>
                <p className={`text-sm mt-2 ${darkMode ? "text-purple-200" : "text-pink-700"}`}>
                  {difference === 0 ? "yay, uangnya pas hari ini ✨" : 
                   difference > 0 ? "ada uang lebih 💰" :
                   "coba cek transaksi atau kembalian tadi 😔"}
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Transaction History */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className={`mt-6 p-6 rounded-2xl ${darkMode ? "bg-purple-800/30 backdrop-blur-md border-purple-700/50" : "bg-teal-50/60 backdrop-blur-md border-teal-200/50"} shadow-lg border`}
        >
          <div className="flex justify-between items-center mb-4">
            <h2 className={`text-xl font-bold ${darkMode ? "text-purple-100" : "text-pink-900"}`}>Riwayat Transaksi</h2>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className={`px-3 py-2 rounded-lg border ${darkMode ? "bg-purple-900/50 border-purple-700/50 text-purple-100" : "bg-pink-100/60 border-pink-200/60 text-pink-900"} focus:outline-none focus:ring-2 focus:ring-pink-400 backdrop-blur-sm`}
            >
              <option value="all">Semua Kategori</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
          
          {filteredTransactions.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-6xl mb-4">🐰</div>
              <p className={`${darkMode ? "text-purple-300" : "text-pink-600"}`}>
                Belum ada transaksi hari ini...
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {filteredTransactions.map((transaction) => {
                const category = categories.find(c => c.id === transaction.category);
                const Icon = category?.icon || Package;
                return (
                  <motion.div
                    key={transaction.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={`flex items-center justify-between p-3 rounded-xl ${darkMode ? "bg-purple-900/30 hover:bg-purple-900/50" : "bg-teal-50/40 hover:bg-teal-50/60"} hover:shadow-md transition-all backdrop-blur-sm`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${category?.color}`}>
                        <Icon size={16} />
                      </div>
                      <div>
                        <p className={`font-medium ${darkMode ? "text-purple-100" : "text-pink-900"}`}>
                          {transaction.name}
                        </p>
                        <p className={`text-xs ${darkMode ? "text-purple-300" : "text-pink-600"}`}>
                          {transaction.timestamp} • {transaction.note}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`font-bold ${darkMode ? "text-purple-100" : "text-pink-900"}`}>
                        Rp {transaction.amount.toLocaleString("id-ID")}
                      </span>
                      <button
                        onClick={() => handleEdit(transaction)}
                        className={`p-1 rounded transition-all ${darkMode ? "text-sky-400 hover:bg-sky-900/30" : "text-sky-600 hover:bg-sky-100"}`}
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(transaction.id)}
                        className={`p-1 rounded transition-all ${darkMode ? "text-rose-400 hover:bg-rose-900/30" : "text-rose-600 hover:bg-rose-100"}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Confirmation Dialog */}
        {showConfirmDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", damping: 20 }}
              className={`p-8 rounded-3xl max-w-md w-full ${
                darkMode 
                  ? "bg-purple-900/90 border-purple-700/50" 
                  : "bg-pink-100/95 border-pink-300/50"
              } border-2 shadow-2xl`}
            >
              <div className="text-center">
                <div className="text-6xl mb-4">🤔</div>
                <h3 className={`text-2xl font-bold mb-3 ${darkMode ? "text-purple-100" : "text-pink-900"}`}>
                  udaa selesaii?
                </h3>
                <p className={`mb-6 ${darkMode ? "text-purple-200" : "text-pink-700"}`}>
                  Yakin udah selesai jaga kantin hari ini?<br/>
                  Data akan disimpan dan tidak bisa diubah lagi~
                </p>
                
                <div className="space-y-3">
                  <button
                    onClick={confirmComplete}
                    className="w-full py-3 px-6 rounded-2xl font-medium transition-all transform hover:scale-105 bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-lg hover:from-green-600 hover:to-emerald-600"
                  >
                    udaaa 
                  </button>
                  <button
                    onClick={cancelComplete}
                    className="w-full py-3 px-6 rounded-2xl font-medium transition-all transform hover:scale-105 bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-lg hover:from-rose-600 hover:to-pink-600"
                  >
                    belumm, kepencett 
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
