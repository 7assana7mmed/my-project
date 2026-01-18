"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Pill, Warehouse, AlertTriangle, Calendar, Activity } from "lucide-react"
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

export default function Dashboard() {
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [stats, setStats] = useState({
    totalMedicines: 0,
    totalPackages: 0,
    expiringSoon: 0,
    lowStock: 0
  })

  // دالة لحساب حالة تاريخ الصلاحية
  const getExpiryStatus = (expiryDate: string) => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const expiry = new Date(expiryDate)
    expiry.setHours(0, 0, 0, 0)
    
    const diffTime = expiry.getTime() - today.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    const diffMonths = diffDays / 30

    if (diffDays < 0) {
      return "expired"
    } else if (diffMonths < 6) {
      return "expiring_soon"
    } else {
      return "valid"
    }
  }

  // دالة لحساب الإحصائيات
  const calculateStats = (medicinesData: Medicine[]) => {
    const totalMedicines = medicinesData.length
    const totalPackages = medicinesData.reduce((sum, m) => sum + m.quantity, 0)
    const expiringSoon = medicinesData.filter(m => {
      const status = getExpiryStatus(m.expiryDate)
      return status === "expiring_soon" || status === "expired"
    }).length
    const lowStock = medicinesData.filter(m => m.quantity < 10).length

    console.log("📊 Dashboard: حساب الإحصائيات:", {
      totalMedicines,
      totalPackages,
      expiringSoon,
      lowStock
    })

    setStats({
      totalMedicines,
      totalPackages,
      expiringSoon,
      lowStock
    })
  }

  // تحميل البيانات من Supabase
  useEffect(() => {
    const loadMedicines = async () => {
      try {
        console.log("🔄 Dashboard: جاري تحميل البيانات من Supabase...")
        
        const { data, error } = await supabase
          .from('medicines')
          .select('*')
          .order('created_at', { ascending: false })

        if (error) {
          console.error("❌ Dashboard: خطأ في تحميل البيانات:", error)
          setMedicines([])
          calculateStats([])
          return
        }

        if (data) {
          console.log("✅ Dashboard: تم تحميل البيانات بنجاح:", data.length, "دواء")
          const localMedicines = data.map(supabaseToLocal)
          setMedicines(localMedicines)
          calculateStats(localMedicines)
        } else {
          setMedicines([])
          calculateStats([])
        }
      } catch (error) {
        console.error("❌ Dashboard: خطأ غير متوقع:", error)
        setMedicines([])
        calculateStats([])
      }
    }

    // تحميل البيانات عند التحميل الأول
    loadMedicines()

    // الاستماع لتغييرات من نفس النافذة (عند إضافة/حذف دواء)
    const handleMedicinesUpdated = () => {
      console.log("🔄 Dashboard: تم استلام إشعار تحديث، جاري إعادة تحميل البيانات...")
      loadMedicines()
    }

    window.addEventListener("medicinesUpdated", handleMedicinesUpdated)

    // تحديث دوري كل 3 ثوان للتأكد من التحديث الفوري
    const interval = setInterval(() => {
      loadMedicines()
    }, 3000)

    return () => {
      window.removeEventListener("medicinesUpdated", handleMedicinesUpdated)
      clearInterval(interval)
    }
  }, [])

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      <div className="container mx-auto p-4 sm:p-6 lg:p-8">
        {/* Header */}
        <header className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-600 p-2">
                <Pill className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-white">
                  Emo Systems
                </h1>
                <p className="text-sm text-blue-200">نظام إدارة مخازن الأدوية الذكي</p>
              </div>
            </div>
          </div>
        </header>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white/10 backdrop-blur-lg rounded-lg p-6 border border-white/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-200 mb-1">إجمالي الأدوية</p>
                <p className="text-3xl font-bold text-white font-mono tabular-nums">{formatNumber(stats.totalMedicines)}</p>
              </div>
              <Pill className="h-12 w-12 text-blue-300" />
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-lg rounded-lg p-6 border border-white/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-200 mb-1">المخزون المنخفض</p>
                <p className="text-3xl font-bold text-red-400 font-mono tabular-nums">{formatNumber(stats.lowStock)}</p>
              </div>
              <AlertTriangle className="h-12 w-12 text-red-300" />
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-lg rounded-lg p-6 border border-white/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-200 mb-1">ينتهي قريباً</p>
                <p className="text-3xl font-bold text-yellow-400 font-mono tabular-nums">{formatNumber(stats.expiringSoon)}</p>
              </div>
              <Calendar className="h-12 w-12 text-yellow-300" />
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-lg rounded-lg p-6 border border-white/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-200 mb-1">إجمالي العبوات</p>
                <p className="text-3xl font-bold text-white font-mono tabular-nums">{formatNumber(stats.totalPackages)}</p>
              </div>
              <Warehouse className="h-12 w-12 text-green-300" />
            </div>
          </div>
        </div>

        {/* Urgent Alerts */}
        {(() => {
          const expiredMedicines = medicines.filter(m => {
            const status = getExpiryStatus(m.expiryDate)
            return status === "expired"
          })
          
          const expiringThisMonth = medicines.filter(m => {
            const today = new Date()
            const expiry = new Date(m.expiryDate)
            const diffTime = expiry.getTime() - today.getTime()
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
            const status = getExpiryStatus(m.expiryDate)
            return status === "expiring_soon" && diffDays <= 30 && diffDays >= 0
          })

          if (expiredMedicines.length > 0 || expiringThisMonth.length > 0) {
            return (
              <div className="bg-white rounded-lg shadow-xl p-6 mb-8 border-l-4 border-red-500">
                <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                  تنبيهات عاجلة
                </h2>
                <div className="space-y-3">
                  {expiredMedicines.length > 0 && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <div className="flex items-start gap-3">
                        <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <h3 className="font-bold text-red-800 mb-2">
                            أدوية منتهية الصلاحية ({formatNumber(expiredMedicines.length)})
                          </h3>
                          <div className="space-y-2">
                            {expiredMedicines.slice(0, 3).map(medicine => (
                              <div key={medicine.id} className="text-sm text-red-700">
                                <span className="font-semibold">{medicine.medicineName}</span> - {medicine.concentration} - رقم التشغيلة: {medicine.batchNumber}
                              </div>
                            ))}
                            {expiredMedicines.length > 3 && (
                              <div className="text-sm text-red-600 font-medium">
                                و {formatNumber(expiredMedicines.length - 3)} دواء آخر...
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {expiringThisMonth.length > 0 && (
                    <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                      <div className="flex items-start gap-3">
                        <Calendar className="h-5 w-5 text-orange-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <h3 className="font-bold text-orange-800 mb-2">
                            أدوية تنتهي هذا الشهر ({formatNumber(expiringThisMonth.length)})
                          </h3>
                          <div className="space-y-2">
                            {expiringThisMonth.slice(0, 3).map(medicine => {
                              const today = new Date()
                              const expiry = new Date(medicine.expiryDate)
                              const diffDays = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
                              return (
                                <div key={medicine.id} className="text-sm text-orange-700">
                                  <span className="font-semibold">{medicine.medicineName}</span> - {medicine.concentration} - ينتهي خلال {formatNumber(diffDays)} يوم
                                </div>
                              )
                            })}
                            {expiringThisMonth.length > 3 && (
                              <div className="text-sm text-orange-600 font-medium">
                                و {formatNumber(expiringThisMonth.length - 3)} دواء آخر...
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          }
          return null
        })()}

        {/* Quick Actions */}
        <div className="bg-white rounded-lg shadow-xl p-6 mb-8">
          <h2 className="text-xl font-bold text-gray-800 mb-4">الإجراءات السريعة</h2>
          <div className="flex flex-wrap gap-4">
            <Link href="/inventory">
              <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                <Warehouse className="h-4 w-4 ml-2" />
                إدارة مخزن الأدوية
              </Button>
            </Link>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-lg shadow-xl p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Activity className="h-5 w-5 text-blue-600" />
            النشاط الأخير
          </h2>
          {medicines.length === 0 ? (
            <div className="text-center py-8">
              <Pill className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">لا توجد أدوية في المخزن حالياً</p>
              <Link href="/inventory">
                <Button className="mt-4 bg-blue-600 hover:bg-blue-700">
                  <Warehouse className="h-4 w-4 ml-2" />
                  إضافة دواء جديد
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {medicines
                .filter(m => {
                  const status = getExpiryStatus(m.expiryDate)
                  return status === "expiring_soon" || status === "expired" || m.quantity < 10
                })
                .slice(0, 3)
                .map((medicine) => {
                  const status = getExpiryStatus(medicine.expiryDate)
                  const isLowStock = medicine.quantity < 10
                  const isExpiring = status === "expiring_soon" || status === "expired"
                  
                  let borderColor = "border-blue-600"
                  let message = "تم إضافة دواء جديد"
                  let details = `${medicine.medicineName} ${medicine.concentration}`

                  if (status === "expired") {
                    borderColor = "border-red-500"
                    message = "تنبيه: دواء منتهي الصلاحية"
                    details = `${medicine.medicineName} ${medicine.concentration} - منتهي`
                  } else if (status === "expiring_soon") {
                    borderColor = "border-yellow-500"
                    message = "تنبيه: دواء ينتهي قريباً"
                    const today = new Date()
                    const expiry = new Date(medicine.expiryDate)
                    const diffMonths = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24 * 30))
                    details = `${medicine.medicineName} ${medicine.concentration} - ينتهي خلال ${formatNumber(diffMonths)} شهور`
                  } else if (isLowStock) {
                    borderColor = "border-red-500"
                    message = "تنبيه: مخزون منخفض"
                    details = `${medicine.medicineName} ${medicine.concentration} - الكمية: ${formatNumber(medicine.quantity)} عبوة`
                  }

                  return (
                    <div key={medicine.id} className={`flex items-center justify-between p-3 bg-gray-50 rounded-lg border-r-4 ${borderColor}`}>
                      <div>
                        <p className="font-medium text-gray-800">{message}</p>
                        <p className="text-sm text-gray-500">{details}</p>
                      </div>
                    </div>
                  )
                })}
              {medicines.filter(m => {
                const status = getExpiryStatus(m.expiryDate)
                return status === "expiring_soon" || status === "expired" || m.quantity < 10
              }).length === 0 && (
                <div className="text-center py-4 text-gray-600">
                  <p>لا توجد تنبيهات حالياً - جميع الأدوية في حالة جيدة</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}