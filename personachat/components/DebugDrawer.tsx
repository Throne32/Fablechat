import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Activity, Server, Database, Clock, Zap } from 'lucide-react';
import { api } from '../lib/api';
import { DebugState } from '../types';

interface DebugDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  sessionId?: string | number;
}

export const DebugDrawer: React.FC<DebugDrawerProps> = ({ isOpen, onClose, sessionId }) => {
  const [sessionStats, setSessionStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && sessionId) {
      setLoading(true);
      
      // 只获取会话专属统计
      api.getSessionStats(sessionId)
        .then((stats) => {
          console.log('📈 会话统计:', stats);
          setSessionStats(stats);
        })
        .catch((error) => {
          console.error('获取会话统计失败:', error);
          setSessionStats(null);
        })
        .finally(() => setLoading(false));
    }
  }, [isOpen, sessionId]);

  // Handle ESC key
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
          />
          
          {/* Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 bottom-0 w-full sm:w-96 bg-background border-l border-border shadow-2xl z-50 flex flex-col"
          >
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary" />
                系统状态 (Debug)
              </h2>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-muted rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {loading ? (
                <div className="flex justify-center py-10">
                  <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
                </div>
              ) : sessionStats ? (
                <>
                  <div className="text-xs font-semibold text-primary uppercase tracking-wide mb-4">
                    当前会话统计 #{sessionStats.session_id}
                  </div>
                  
                  <MetricCard 
                    icon={<Database className="w-4 h-4 text-indigo-500" />}
                    label="角色"
                    value={sessionStats.role_name || `ID: ${sessionStats.role_id}`}
                  />
                  
                  <div className="grid grid-cols-3 gap-3">
                    <MetricCard 
                      icon={<Activity className="w-4 h-4 text-blue-500" />}
                      label="总消息数"
                      value={sessionStats.total_messages}
                    />
                    <MetricCard 
                      icon={<Activity className="w-4 h-4 text-green-500" />}
                      label="用户消息"
                      value={sessionStats.user_messages}
                    />
                    <MetricCard 
                      icon={<Activity className="w-4 h-4 text-purple-500" />}
                      label="AI回复"
                      value={sessionStats.assistant_messages}
                    />
                  </div>
                  
                  <div className="p-4 bg-muted/50 rounded-lg space-y-2 text-sm font-mono">
                    <div className="text-xs font-semibold text-muted-foreground uppercase mb-3">
                      Token 使用（估算）
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">输入 Token:</span>
                      <span className="font-semibold">{sessionStats.estimated_input_tokens?.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">输出 Token:</span>
                      <span className="font-semibold">{sessionStats.estimated_output_tokens?.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-border">
                      <span className="text-muted-foreground">总计:</span>
                      <span className="font-bold text-primary">
                        {sessionStats.estimated_total_tokens?.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-border">
                      <span className="text-muted-foreground">总字符数:</span>
                      <span className="font-semibold">
                        {sessionStats.total_characters?.toLocaleString()}
                      </span>
                    </div>
                  </div>
                  
                  <MetricCard 
                    icon={<Clock className="w-4 h-4 text-amber-500" />}
                    label="会话时长"
                    value={sessionStats.duration_seconds >= 60 
                      ? `${Math.floor(sessionStats.duration_seconds / 60)}分${sessionStats.duration_seconds % 60}秒`
                      : `${sessionStats.duration_seconds}秒`}
                  />
                </>
              ) : (
                <div className="text-center text-muted-foreground py-10">
                  <Activity className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>无法获取数据</p>
                  <p className="text-xs mt-2">请检查后端服务</p>
                </div>
              )}
            </div>
            
            <div className="p-4 border-t border-border bg-muted/20">
              <p className="text-xs text-muted-foreground text-center">
                {sessionStats ? `会话 #${sessionStats.session_id} 统计` : 'PersonaChat 统计面板'}
              </p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

const MetricCard = ({ icon, label, value, highlight = false }: any) => (
  <div className={`p-4 rounded-xl border transition-colors ${highlight ? 'bg-destructive/10 border-destructive' : 'bg-card border-border'}`}>
    <div className="flex items-center gap-2 mb-2">
      {icon}
      <span className="text-sm text-muted-foreground font-medium">{label}</span>
    </div>
    <div className="text-2xl font-bold tracking-tight">{value}</div>
  </div>
);
