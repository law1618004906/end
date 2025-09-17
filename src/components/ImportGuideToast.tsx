"use client";

import React, { useState, useEffect } from 'react';
import { X, FileText, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface ImportGuideToastProps {
  isVisible: boolean;
  onClose: () => void;
  onProceed: () => void;
  title?: string;
  requiredColumns?: string[];
  formatInfo?: string;
}

export function ImportGuideToast({
  isVisible,
  onClose,
  onProceed,
  title = "دليل استيراد البيانات",
  requiredColumns = [
    "الاسم الكامل (full_name)",
    "اسم القائد (leader_name)",
    "عدد الأصوات (votes_count - اختياري)"
  ],
  formatInfo = "يجب أن يكون الملف بصيغة Excel (.xlsx) أو CSV مع الأعمدة المطلوبة"
}: ImportGuideToastProps) {
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (isVisible) {
      setIsAnimating(true);
      // إغلاق تلقائي بعد 10 ثوان
      const timer = setTimeout(() => {
        onClose();
      }, 10000);

      return () => clearTimeout(timer);
    } else {
      setIsAnimating(false);
    }
  }, [isVisible, onClose]);

  if (!isVisible) return null;

  return (
    <div className={`fixed top-6 left-6 z-50 transition-all duration-300 ${
      isAnimating ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-0'
    }`}>
      <Card className="w-96 shadow-2xl border-0 bg-gradient-to-br from-[#0f1724] to-[#071022] text-white/95 rounded-lg overflow-hidden">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-1 rounded-md bg-blue-600/20">
                <FileText className="h-5 w-5 text-blue-400" />
              </div>
              <CardTitle className="text-lg text-white">{title}</CardTitle>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0 text-white/60 hover:bg-white/5"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="p-1 rounded bg-amber-500/10">
              <AlertCircle className="h-5 w-5 text-amber-400 mt-0.5 flex-shrink-0" />
            </div>
            <div className="text-sm text-white/80">
              {formatInfo}
            </div>
          </div>

          <div>
            <h4 className="font-medium text-sm mb-2 text-white/90">الأعمدة المطلوبة:</h4>
            <ul className="text-sm space-y-1 text-white/80">
              {requiredColumns.map((column, index) => (
                <li key={index} className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-400 rounded-full flex-shrink-0"></span>
                  {column}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              onClick={onProceed}
              size="sm"
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
            >
              متابعة الاستيراد
            </Button>
            <Button
              variant="outline"
              onClick={onClose}
              size="sm"
              className="text-white/80 border-white/10"
            >
              إلغاء
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Hook لإدارة حالة التنبيه
export function useImportGuide() {
  const [isVisible, setIsVisible] = useState(false);

  const showGuide = () => setIsVisible(true);
  const hideGuide = () => setIsVisible(false);

  return {
    isVisible,
    showGuide,
    hideGuide
  };
}
