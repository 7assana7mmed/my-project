"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Package2, Plus, ArrowRight, AlertCircle, Search, X, Pill, Calendar, Package, FileDown, Loader2 } from "lucide-react"
import { formatNumber } from "@/lib/utils"
import { supabase, type Medicine as SupabaseMedicine } from "@/lib/supabase"

interface Medicine {
  id: string
  medicineName: string
  concentration: string
  batchNumber: string
  expiryDate: string
  quantity: number
  shelfId: string
}

// تحويل من Supabase format إلى Local format
const supabaseToLocal = (med: SupabaseMedicine): Medicine => ({
  id: med.id,
  medicineName: med.medicine_name,
  concentration: med.concentration,
  batchNumber: med.batch_number,
  expiryDate: med.expiry_date,
  quantity: med.quantity,
  shelfId: med.shelf_id
})

// تحويل من Local format إلى Supabase format
// ملاحظة: لا نرسل id, created_at, updated_at - يتم توليدها تلقائياً من Supabase
const localToSupabase = (med: Medicine) => {
  const data: any = {
    medicine_name: med.medicineName,
    concentration: med.concentration,
    batch_number: med.batchNumber,
    expiry_date: med.expiryDate,
    quantity: med.quantity,
    shelf_id: med.shelfId
  }
  // إزالة أي حقول غير موجودة أو يجب أن تكون تلقائية
  delete data.id
  delete data.created_at
  delete data.updated_at
  return data
}

// البيانات الافتراضية للأدوية
const defaultMedicines: Medicine[] = [
  { 
    id: "1", 
    medicineName: "باراسيتامول", 
    concentration: "500mg", 
    batchNumber: "BATCH-2024-001", 
    expiryDate: "2025-12-31", 
    quantity: 150, 
    shelfId: "A-12" 
  },
  { 
    id: "2", 
    medicineName: "أموكسيسيلين", 
    concentration: "250mg", 
    batchNumber: "BATCH-2024-045", 
    expiryDate: "2024-08-15", 
    quantity: 45, 
    shelfId: "B-08" 
  },
  { 
    id: "3", 
    medicineName: "إيبوبروفين", 
    concentration: "400mg", 
    batchNumber: "BATCH-2024-112", 
    expiryDate: "2026-03-20", 
    quantity: 200, 
    shelfId: "A-15" 
  },
  { 
    id: "4", 
    medicineName: "أزيثرومايسين", 
    concentration: "500mg", 
    batchNumber: "BATCH-2024-023", 
    expiryDate: "2024-06-10", 
    quantity: 30, 
    shelfId: "C-05" 
  },
  { 
    id: "5", 
    medicineName: "سيفالكسين", 
    concentration: "250mg", 
    batchNumber: "BATCH-2024-078", 
    expiryDate: "2025-11-30", 
    quantity: 80, 
    shelfId: "B-12" 
  },
]

export default function InventoryPage() {
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [newMedicine, setNewMedicine] = useState({
    medicineName: "",
    concentration: "",
    batchNumber: "",
    expiryDate: "",
    quantity: "",
    shelfId: ""
  })

  // تحميل البيانات من Supabase عند التحميل
  useEffect(() => {
    loadMedicines()
  }, [])

  const loadMedicines = async () => {
    try {
      setIsLoading(true)
      console.log("🔄 جاري تحميل البيانات من Supabase...")
      
      const { data, error } = await supabase
        .from('medicines')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        console.error("❌ خطأ في تحميل البيانات:", error)
        alert("حدث خطأ في تحميل البيانات: " + error.message)
        setIsLoading(false)
        return
      }

      if (data) {
        console.log("✅ تم تحميل البيانات بنجاح:", data.length, "دواء")
        const localMedicines = data.map(supabaseToLocal)
        setMedicines(localMedicines)
        // إرسال event لتحديث Dashboard
        window.dispatchEvent(new Event("medicinesUpdated"))
      }
    } catch (error) {
      console.error("❌ خطأ غير متوقع:", error)
      alert("حدث خطأ غير متوقع في تحميل البيانات")
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddMedicine = async () => {
    if (newMedicine.medicineName && newMedicine.concentration && newMedicine.batchNumber && 
        newMedicine.expiryDate && newMedicine.quantity && newMedicine.shelfId) {
      const quantity = parseInt(newMedicine.quantity)
      
      if (isNaN(quantity) || quantity < 0) {
        alert("الرجاء إدخال كمية صحيحة")
        return
      }

      // التحقق من صحة تاريخ الصلاحية
      const expiryDate = new Date(newMedicine.expiryDate)
      if (isNaN(expiryDate.getTime())) {
        alert("الرجاء إدخال تاريخ صلاحية صحيح")
        return
      }

      try {
        setIsLoading(true)
        console.log("💾 جاري حفظ الدواء في Supabase...")

        // إعداد البيانات للـ Supabase (بدون id, created_at, updated_at)
        const medicineData = {
          medicine_name: newMedicine.medicineName.trim(),
          concentration: newMedicine.concentration.trim(),
          batch_number: newMedicine.batchNumber.trim(),
          expiry_date: newMedicine.expiryDate,
          quantity: quantity,
          shelf_id: newMedicine.shelfId.trim()
        }

        console.log("📤 البيانات المرسلة إلى Supabase:", medicineData)

        const { data, error } = await supabase
          .from('medicines')
          .insert([medicineData])
          .select()

        if (error) {
          console.error("❌ خطأ في حفظ البيانات:", error)
          console.error("❌ تفاصيل الخطأ الكاملة:", {
            message: error.message,
            details: error.details,
            hint: error.hint,
            code: error.code
          })
          const errorMsg = error.message + (error.details ? `\nالتفاصيل: ${error.details}` : "") + (error.hint ? `\nتلميح: ${error.hint}` : "")
          alert("حدث خطأ في حفظ الدواء:\n" + errorMsg)
          setIsLoading(false)
          return
        }

        if (data && data.length > 0) {
          console.log("✅ تم حفظ الدواء بنجاح:", data[0])
          const newMedicineLocal = supabaseToLocal(data[0])
          setMedicines([newMedicineLocal, ...medicines])
          setNewMedicine({ medicineName: "", concentration: "", batchNumber: "", expiryDate: "", quantity: "", shelfId: "" })
          setIsDialogOpen(false)
          
          // إرسال event لتحديث Dashboard
          window.dispatchEvent(new Event("medicinesUpdated"))
        }
      } catch (error) {
        console.error("❌ خطأ غير متوقع:", error)
        alert("حدث خطأ غير متوقع في حفظ الدواء")
      } finally {
        setIsLoading(false)
      }
    } else {
      alert("الرجاء ملء جميع الحقول المطلوبة")
    }
  }

  const isLowStock = (quantity: number) => quantity < 10

  // دالة لطباعة التقرير
  const handlePrintReport = () => {
    console.log("🖱️ تم الضغط على زر تحميل التقرير")
    console.log("📦 الأدوية المتاحة:", medicines)
    
    const lowStockMedicines = medicines.filter(m => m.quantity < 50)
    console.log("⚠️ الأدوية الناقصة (أقل من 50 علبة):", lowStockMedicines.length)
    
    if (lowStockMedicines.length === 0) {
      alert("لا توجد أدوية ناقصة (أقل من 50 علبة)")
      return
    }
    
    // فتح نافذة الطباعة
    window.print()
  }

  // حساب حالة تاريخ الصلاحية
  const getExpiryStatus = (expiryDate: string) => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const expiry = new Date(expiryDate)
    expiry.setHours(0, 0, 0, 0)
    
    const diffTime = expiry.getTime() - today.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    const diffMonths = diffDays / 30

    if (diffDays < 0) {
      return { status: "منتهي", color: "bg-red-100 text-red-800 border-red-300", icon: "expired" }
    } else if (diffMonths < 6) {
      return { status: "ينتهي قريباً", color: "bg-yellow-100 text-yellow-800 border-yellow-300", icon: "warning" }
    } else {
      return { status: "صالح", color: "bg-green-100 text-green-800 border-green-300", icon: "valid" }
    }
  }

  // تنسيق التاريخ للعرض
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" })
  }

  // تصفية الأدوية حسب البحث
  const filteredMedicines = medicines.filter(medicine =>
    medicine.medicineName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    medicine.batchNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
    medicine.shelfId.toLowerCase().includes(searchQuery.toLowerCase()) ||
    medicine.concentration.toLowerCase().includes(searchQuery.toLowerCase())
  )

  // تصفية الأدوية الناقصة للطباعة
  const lowStockMedicines = medicines.filter(m => m.quantity < 50)

  return (
    <>
      {/* Print Section - يظهر فقط عند الطباعة */}
      <div className="print-only hidden">
        <div className="print-container">
          {/* Header */}
          <div className="print-header">
            <div className="print-logo">
              <h1 className="print-company-name">Emo Systems</h1>
              <p className="print-company-subtitle">نظام إدارة مخازن الأدوية</p>
            </div>
          </div>

          {/* Report Title */}
          <div className="print-title-section">
            <h2 className="print-title">تقرير النواقص - Low Stock Report</h2>
            <p className="print-date">
              تاريخ التقرير: {new Date().toLocaleDateString("ar-EG", {
                year: "numeric",
                month: "long",
                day: "numeric"
              })}
            </p>
          </div>

          {/* Table */}
          <div className="print-table-container">
            <table className="print-table">
              <thead>
                <tr>
                  <th>اسم الدواء</th>
                  <th>التركيز</th>
                  <th>الكمية المتبقية</th>
                  <th>مكان الرف</th>
                </tr>
              </thead>
              <tbody>
                {lowStockMedicines.map((medicine) => (
                  <tr key={medicine.id}>
                    <td>{medicine.medicineName}</td>
                    <td>{medicine.concentration}</td>
                    <td className="text-center">{formatNumber(medicine.quantity)}</td>
                    <td className="text-center">{medicine.shelfId}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Summary */}
          <div className="print-summary">
            <p><strong>إجمالي الأدوية الناقصة:</strong> {formatNumber(lowStockMedicines.length)}</p>
            <p><strong>إجمالي العبوات الناقصة:</strong> {formatNumber(lowStockMedicines.reduce((sum, m) => sum + m.quantity, 0))}</p>
          </div>

          {/* Footer */}
          <div className="print-footer">
            <p>تم إنشاء هذا التقرير تلقائياً بواسطة نظام Emo Systems</p>
          </div>
        </div>
      </div>

      {/* Normal View - يخفي عند الطباعة */}
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 no-print">
        <div className="container mx-auto p-4 sm:p-6 lg:p-8 no-print">
        {/* Header */}
        <header className="mb-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link href="/">
                <Button variant="ghost" className="text-white hover:bg-white/10">
                  <ArrowRight className="h-4 w-4 ml-2" />
                  العودة للوحة التحكم
                </Button>
              </Link>
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-blue-600 p-2">
                  <Pill className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-white">مخزن الأدوية</h1>
                  <p className="text-sm text-blue-200">نظام إدارة مخزون الأدوية - Emo Systems</p>
                </div>
              </div>
            </div>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-blue-600 hover:bg-blue-700 text-white w-full sm:w-auto shadow-lg">
                  <Plus className="h-4 w-4 ml-2" />
                  إضافة دواء جديد
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold text-gray-800 flex items-center gap-2">
                    <Pill className="h-5 w-5 text-blue-600" />
                    إضافة دواء جديد
                  </DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="medicineName" className="text-sm font-medium">اسم الدواء *</Label>
                    <Input
                      id="medicineName"
                      value={newMedicine.medicineName}
                      onChange={(e) => setNewMedicine({ ...newMedicine, medicineName: e.target.value })}
                      placeholder="أدخل اسم الدواء"
                      className="w-full"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="concentration" className="text-sm font-medium">التركيز *</Label>
                      <Input
                        id="concentration"
                        value={newMedicine.concentration}
                        onChange={(e) => setNewMedicine({ ...newMedicine, concentration: e.target.value })}
                        placeholder="مثال: 500mg"
                        className="w-full"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="batchNumber" className="text-sm font-medium">رقم التشغيلة *</Label>
                      <Input
                        id="batchNumber"
                        value={newMedicine.batchNumber}
                        onChange={(e) => setNewMedicine({ ...newMedicine, batchNumber: e.target.value })}
                        placeholder="مثال: BATCH-2024-001"
                        className="w-full"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="expiryDate" className="text-sm font-medium">تاريخ الصلاحية *</Label>
                      <Input
                        id="expiryDate"
                        type="date"
                        value={newMedicine.expiryDate}
                        onChange={(e) => setNewMedicine({ ...newMedicine, expiryDate: e.target.value })}
                        className="w-full"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="quantity" className="text-sm font-medium">الكمية (العبوات) *</Label>
                      <Input
                        id="quantity"
                        type="number"
                        min="0"
                        value={newMedicine.quantity}
                        onChange={(e) => setNewMedicine({ ...newMedicine, quantity: e.target.value })}
                        placeholder="0"
                        className="w-full"
                      />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="shelfId" className="text-sm font-medium">مكان الرف (Shelf ID) *</Label>
                    <Input
                      id="shelfId"
                      value={newMedicine.shelfId}
                      onChange={(e) => setNewMedicine({ ...newMedicine, shelfId: e.target.value })}
                      placeholder="مثال: A-12"
                      className="w-full"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setIsDialogOpen(false)
                      setNewMedicine({ medicineName: "", concentration: "", batchNumber: "", expiryDate: "", quantity: "", shelfId: "" })
                    }}
                  >
                    إلغاء
                  </Button>
                  <Button 
                    onClick={handleAddMedicine} 
                    className="bg-blue-600 hover:bg-blue-700"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 ml-2 animate-spin" />
                        جاري الحفظ...
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4 ml-2" />
                        إضافة الدواء
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </header>

        {/* Search Bar */}
        <div className="bg-white rounded-lg shadow-xl p-4 sm:p-6 mb-6">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <Input
                type="text"
                placeholder="ابحث عن دواء بالاسم، رقم التشغيلة، مكان الرف، أو التركيز..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-10 w-full border-gray-300 focus:border-blue-600 focus:ring-blue-600"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="flex items-center gap-3">
              {searchQuery && (
                <div className="text-sm text-gray-600 whitespace-nowrap font-mono tabular-nums">
                  {formatNumber(filteredMedicines.length)} دواء
                </div>
              )}
              <Button
                onClick={handlePrintReport}
                className="bg-red-600 hover:bg-red-700 text-white w-full sm:w-auto no-print"
                disabled={medicines.filter(m => m.quantity < 50).length === 0}
              >
                <FileDown className="h-4 w-4 ml-2" />
                تحميل تقرير النواقص (PDF)
              </Button>
            </div>
          </div>
        </div>

        {/* Medicines Table */}
        <div className="bg-white rounded-lg shadow-xl overflow-hidden">
          {isLoading ? (
            <div className="p-12 text-center">
              <Loader2 className="h-12 w-12 text-blue-600 mx-auto mb-4 animate-spin" />
              <p className="text-gray-600 text-lg font-medium">جاري تحميل البيانات...</p>
              <p className="text-gray-500 text-sm mt-2">يرجى الانتظار</p>
            </div>
          ) : filteredMedicines.length === 0 ? (
            <div className="p-12 text-center">
              <Pill className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 text-lg font-medium">
                {searchQuery ? "لم يتم العثور على أدوية مطابقة" : "لا توجد أدوية في المخزن"}
              </p>
              {!searchQuery && (
                <Button 
                  onClick={() => setIsDialogOpen(true)}
                  className="mt-4 bg-blue-600 hover:bg-blue-700"
                >
                  <Plus className="h-4 w-4 ml-2" />
                  إضافة دواء جديد
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-blue-600 to-blue-700 text-white">
                  <tr>
                    <th className="px-4 py-4 text-right text-sm font-semibold whitespace-nowrap">اسم الدواء</th>
                    <th className="px-4 py-4 text-right text-sm font-semibold whitespace-nowrap">التركيز</th>
                    <th className="px-4 py-4 text-right text-sm font-semibold whitespace-nowrap">رقم التشغيلة</th>
                    <th className="px-4 py-4 text-right text-sm font-semibold whitespace-nowrap">تاريخ الصلاحية</th>
                    <th className="px-4 py-4 text-right text-sm font-semibold whitespace-nowrap">الكمية</th>
                    <th className="px-4 py-4 text-right text-sm font-semibold whitespace-nowrap">مكان الرف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredMedicines.map((medicine) => {
                    const expiryStatus = getExpiryStatus(medicine.expiryDate)
                    return (
                      <tr key={medicine.id} className="hover:bg-blue-50 transition-colors">
                        <td className="px-4 py-4 text-sm text-gray-800 font-medium whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <Pill className="h-4 w-4 text-blue-600" />
                            {medicine.medicineName}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-600 font-semibold whitespace-nowrap">
                          {medicine.concentration}
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-600 font-mono whitespace-nowrap">
                          {medicine.batchNumber}
                        </td>
                        <td className="px-4 py-4 text-sm whitespace-nowrap">
                          <div className="flex flex-col gap-1">
                            <span className="text-gray-800">{formatDate(medicine.expiryDate)}</span>
                            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border ${expiryStatus.color}`}>
                              {expiryStatus.icon === "expired" && <AlertCircle className="h-3 w-3" />}
                              {expiryStatus.icon === "warning" && <Calendar className="h-3 w-3" />}
                              {expiryStatus.status}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-800 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <Package className="h-4 w-4 text-gray-400" />
                            <span className="font-semibold font-mono tabular-nums">{formatNumber(medicine.quantity)}</span>
                            {isLowStock(medicine.quantity) && (
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200">
                                <AlertCircle className="h-3 w-3" />
                                مخزون منخفض
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-800 font-mono font-semibold whitespace-nowrap">
                          <span className="px-2 py-1 bg-gray-100 rounded border border-gray-300">
                            {medicine.shelfId}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Summary Card */}
        {filteredMedicines.length > 0 && (
          <div className="mt-6 bg-white/10 backdrop-blur-lg rounded-lg p-4 sm:p-6 border border-white/20">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-sm text-blue-200 mb-1">إجمالي الأدوية</p>
                <p className="text-2xl font-bold text-white font-mono tabular-nums">{formatNumber(filteredMedicines.length)}</p>
              </div>
              <div>
                <p className="text-sm text-blue-200 mb-1">إجمالي العبوات</p>
                <p className="text-2xl font-bold text-white font-mono tabular-nums">
                  {formatNumber(filteredMedicines.reduce((sum, m) => sum + m.quantity, 0))}
                </p>
              </div>
              <div>
                <p className="text-sm text-blue-200 mb-1">مخزون منخفض</p>
                <p className="text-2xl font-bold text-red-400 font-mono tabular-nums">
                  {formatNumber(filteredMedicines.filter(m => isLowStock(m.quantity)).length)}
                </p>
              </div>
              <div>
                <p className="text-sm text-blue-200 mb-1">ينتهي قريباً / منتهي</p>
                <p className="text-2xl font-bold text-yellow-400 font-mono tabular-nums">
                  {formatNumber(filteredMedicines.filter(m => {
                    const status = getExpiryStatus(m.expiryDate)
                    return status.icon === "warning" || status.icon === "expired"
                  }).length)}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
    </>
  )
}