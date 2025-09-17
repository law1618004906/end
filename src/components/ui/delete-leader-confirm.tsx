"use client";

import React, { useState, useEffect } from 'react';
import { AlertTriangle, Trash2, UserX, Users } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface DeleteLeaderConfirmProps {
  show: boolean;
  onClose: () => void;
  leaderName: string;
  individualsCount: number;
  availableLeaders: Array<{ id: number; full_name: string; }>;
  onConfirmDelete: (transferToLeaderId?: number) => void;
  loading?: boolean;
}

export default function DeleteLeaderConfirm({ 
  show, 
  onClose, 
  leaderName,
  individualsCount,
  availableLeaders,
  onConfirmDelete,
  loading = false
}: DeleteLeaderConfirmProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [selectedOption, setSelectedOption] = useState<'delete-all' | 'transfer' | null>(null);
  const [transferToLeaderId, setTransferToLeaderId] = useState<number | null>(null);

  useEffect(() => {
    if (show) {
      setIsVisible(true);
      setSelectedOption(null);
      setTransferToLeaderId(null);
    }
  }, [show]);

  const handleClose = () => {
    setIsVisible(false);
    setTimeout(() => {
      onClose();
      setSelectedOption(null);
      setTransferToLeaderId(null);
    }, 300);
  };

  const handleConfirm = () => {
    if (selectedOption === 'delete-all') {
      onConfirmDelete();
    } else if (selectedOption === 'transfer' && transferToLeaderId) {
      onConfirmDelete(transferToLeaderId);
    }
  };

  const isConfirmDisabled = !selectedOption || 
    (selectedOption === 'transfer' && !transferToLeaderId) || 
    loading;

  if (!show && !isVisible) return null;

  return (
    <div 
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-opacity duration-300 ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
      onClick={handleClose}
    >
      <div 
        className={`bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 max-w-lg mx-auto transform transition-all duration-300 ${
          isVisible ? 'scale-100 translate-y-0' : 'scale-95 translate-y-4'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start gap-3 mb-6">
          <div className="flex-shrink-0">
            <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />
            </div>
          </div>
          
          <div className="flex-1 min-w-0">
            <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-2">
              تأكيد حذف القائد
            </h3>
            <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed mb-1">
              هل أنت متأكد من حذف القائد <span className="font-semibold">"{leaderName}"</span>؟
            </p>
            {individualsCount > 0 && (
              <p className="text-amber-600 dark:text-amber-400 text-sm font-medium">
                يحتوي هذا القائد على {individualsCount} فرد/أفراد
              </p>
            )}
          </div>
        </div>

        {/* Options */}
        <div className="space-y-4 mb-6">
          {/* Option 1: Delete all */}
          <div 
            className={`border-2 rounded-xl p-4 cursor-pointer transition-all ${
              selectedOption === 'delete-all' 
                ? 'border-red-500 bg-red-50 dark:bg-red-900/20' 
                : 'border-gray-200 dark:border-gray-600 hover:border-red-300'
            }`}
            onClick={() => setSelectedOption('delete-all')}
          >
            <div className="flex items-center gap-3">
              <div className={`w-4 h-4 rounded-full border-2 ${
                selectedOption === 'delete-all' 
                  ? 'border-red-500 bg-red-500' 
                  : 'border-gray-300 dark:border-gray-500'
              }`}>
                {selectedOption === 'delete-all' && (
                  <div className="w-full h-full rounded-full bg-white scale-50"></div>
                )}
              </div>
              <UserX className="w-5 h-5 text-red-500" />
              <div>
                <p className="font-semibold text-gray-900 dark:text-gray-100">
                  حذف القائد مع جميع الأفراد
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  سيتم حذف القائد و{individualsCount} فرد/أفراد نهائياً
                </p>
              </div>
            </div>
          </div>

          {/* Option 2: Transfer individuals */}
          {availableLeaders.length > 0 && (
            <div 
              className={`border-2 rounded-xl p-4 cursor-pointer transition-all ${
                selectedOption === 'transfer' 
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
                  : 'border-gray-200 dark:border-gray-600 hover:border-blue-300'
              }`}
              onClick={() => setSelectedOption('transfer')}
            >
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-4 h-4 rounded-full border-2 ${
                  selectedOption === 'transfer' 
                    ? 'border-blue-500 bg-blue-500' 
                    : 'border-gray-300 dark:border-gray-500'
                }`}>
                  {selectedOption === 'transfer' && (
                    <div className="w-full h-full rounded-full bg-white scale-50"></div>
                  )}
                </div>
                <Users className="w-5 h-5 text-blue-500" />
                <div>
                  <p className="font-semibold text-gray-900 dark:text-gray-100">
                    نقل الأفراد لقائد آخر
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    نقل {individualsCount} فرد/أفراد لقائد موجود ثم حذف هذا القائد
                  </p>
                </div>
              </div>
              
              {selectedOption === 'transfer' && (
                <div className="mr-7 mt-3">
                  <Label className="text-sm font-medium mb-2 block">اختر القائد المستقبل:</Label>
                  <Select 
                    value={transferToLeaderId?.toString() || ""} 
                    onValueChange={(value) => setTransferToLeaderId(Number(value))}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="اختر قائد..." />
                    </SelectTrigger>
                    <SelectContent>
                      {availableLeaders.map((leader) => (
                        <SelectItem key={leader.id} value={leader.id.toString()}>
                          {leader.full_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <Button 
            variant="outline" 
            onClick={handleClose}
            disabled={loading}
          >
            إلغاء
          </Button>
          <Button 
            variant="destructive"
            onClick={handleConfirm}
            disabled={isConfirmDisabled}
            className="min-w-[100px]"
          >
            {loading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                جاري الحذف...
              </div>
            ) : (
              <>
                <Trash2 className="w-4 h-4 mr-2" />
                تأكيد الحذف
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
