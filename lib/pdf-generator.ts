import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"

interface Medicine {
  id: string
  medicineName: string
  concentration: string
  batchNumber: string
  expiryDate: string
  quantity: number
  shelfId: string
}

const REORDER_THRESHOLD = 50 // حد الطلب: 50 علبة

export function generatePDF(medicines: Medicine[]) {
  try {
    console.log("🚀 بدء إنشاء تقرير PDF...")
    console.log("📊 إجمالي الأدوية:", medicines.length)

    // تصفية الأدوية التي كميتها أقل من حد الطلب (50 علبة)
    const lowStockMedicines = medicines.filter(m => m.quantity < REORDER_THRESHOLD)
    
    console.log("⚠️ الأدوية الناقصة (أقل من", REORDER_THRESHOLD, "علبة):", lowStockMedicines.length)
    console.log("📋 قائمة الأدوية الناقصة:", lowStockMedicines)

    if (lowStockMedicines.length === 0) {
      console.warn("⚠️ لا توجد أدوية ناقصة!")
      alert("لا توجد أدوية ناقصة (أقل من " + REORDER_THRESHOLD + " علبة)")
      return
    }

    // إنشاء PDF جديد
    console.log("📄 إنشاء مستند PDF...")
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4"
    })

    // إضافة شعار Emo Systems (نصي)
    doc.setFontSize(20)
    doc.setTextColor(37, 99, 235) // Blue-600
    doc.text("Emo Systems", 105, 20, { align: "center" })
    
    doc.setFontSize(12)
    doc.setTextColor(100, 100, 100)
    doc.text("نظام إدارة مخازن الأدوية", 105, 28, { align: "center" })

    // عنوان التقرير
    doc.setFontSize(16)
    doc.setTextColor(0, 0, 0)
    doc.text("تقرير النواقص - Low Stock Report", 105, 40, { align: "center" })

    // تاريخ التقرير
    const today = new Date()
    const dateStr = today.toLocaleDateString("ar-EG", {
      year: "numeric",
      month: "long",
      day: "numeric"
    })
    doc.setFontSize(10)
    doc.setTextColor(100, 100, 100)
    doc.text(`تاريخ التقرير: ${dateStr}`, 105, 48, { align: "center" })

    console.log("📅 تاريخ التقرير:", dateStr)

    // إعداد البيانات للجدول
    const tableData = lowStockMedicines.map(medicine => [
      medicine.medicineName,
      medicine.concentration,
      medicine.quantity.toString(),
      medicine.shelfId
    ])

    console.log("📊 بيانات الجدول:", tableData)

    // إضافة الجدول
    console.log("🔨 إضافة الجدول إلى PDF...")
    autoTable(doc, {
      head: [["اسم الدواء", "التركيز", "الكمية المتبقية", "مكان الرف"]],
      body: tableData,
      startY: 55,
      styles: {
        font: "helvetica",
        fontSize: 10,
        cellPadding: 3,
        textColor: [0, 0, 0],
        halign: "right", // محاذاة لليمين للعربية
      },
      headStyles: {
        fillColor: [37, 99, 235], // Blue-600
        textColor: [255, 255, 255],
        fontStyle: "bold",
        halign: "center"
      },
      bodyStyles: {
        halign: "center"
      },
      alternateRowStyles: {
        fillColor: [245, 247, 250]
      },
      columnStyles: {
        0: { cellWidth: 60, halign: "right" }, // اسم الدواء - محاذاة لليمين
        1: { cellWidth: 40, halign: "center" }, // التركيز
        2: { cellWidth: 40, halign: "center" }, // الكمية
        3: { cellWidth: 40, halign: "center" }  // مكان الرف
      },
      margin: { top: 55, left: 14, right: 14 },
      didDrawPage: function (data) {
        // إضافة رقم الصفحة
        doc.setFontSize(8)
        doc.setTextColor(100, 100, 100)
        doc.text(
          `Page ${data.pageNumber}`,
          doc.internal.pageSize.getWidth() / 2,
          doc.internal.pageSize.getHeight() - 10,
          { align: "center" }
        )
      }
    })

    console.log("✅ تم إضافة الجدول بنجاح")

    // ملخص التقرير
    const finalY = (doc as any).lastAutoTable.finalY || 100
    doc.setFontSize(12)
    doc.setTextColor(0, 0, 0)
    doc.text(`إجمالي الأدوية الناقصة: ${lowStockMedicines.length}`, 14, finalY + 15)
    doc.text(`إجمالي العبوات الناقصة: ${lowStockMedicines.reduce((sum, m) => sum + m.quantity, 0)}`, 14, finalY + 22)

    // تذييل
    doc.setFontSize(8)
    doc.setTextColor(100, 100, 100)
    doc.text("تم إنشاء هذا التقرير تلقائياً بواسطة نظام Emo Systems", 105, doc.internal.pageSize.getHeight() - 5, { align: "center" })

    // حفظ الملف
    const dateFormatted = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`
    const fileName = `تقرير نواقص مخازن Emo Systems - ${dateFormatted}.pdf`
    
    console.log("💾 حفظ الملف باسم:", fileName)
    doc.save(fileName)
    console.log("✅ تم إنشاء التقرير بنجاح!")
  } catch (error) {
    console.error("❌ خطأ في إنشاء التقرير:", error)
    alert("حدث خطأ في إنشاء التقرير. يرجى فتح Console للاطلاع على التفاصيل.")
    throw error
  }
}