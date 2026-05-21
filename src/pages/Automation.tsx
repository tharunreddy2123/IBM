import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabase';
import { Zap, CheckCircle, Clock, Play, Pause, Search, RefreshCw } from 'lucide-react';

interface AutomationJob {
  id: string;
  name: string;
  description: string;
  schedule: string;
  job_type: string;
  status: string;
  last_run: string | null;
  next_run: string | null;
  success_count: number;
  failure_count: number;
  created_at: string;
}

export default function Automation() {
  const { isDark } = useTheme();
  const [automations, setAutomations] = useState<AutomationJob[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: dbError } = await supabase.from('automation_jobs').select('*').order('created_at', { ascending: false });
      if (dbError) throw dbError;
      setAutomations((data || []) as AutomationJob[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch');
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const toggleJob = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'paused' : 'active';
    await supabase.from('automation_jobs').update({ status: newStatus }).eq('id', id);
    setAutomations(prev => prev.map(a => a.id === id ? { ...a, status: newStatus } : a));
  };

  const filtered = automations.filter(a => {
    const matchSearch = a.name.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === 'all' || a.job_type === typeFilter;
    return matchSearch && matchType;
  });

  const typeIcon = (type: string) => {
    switch (type) {
      case 'health_check': return <CheckCircle size={16} className="text-blue-400" />;
      case 'report': return <Clock size={16} className="text-cyan-400" />;
      case 'cron_job': return <Play size={16} className="text-emerald-400" />;
      default: return <Zap size={16} className="text-gray-400" />;
    }
  };

  const typeBg = (type: string) => {
    switch (type) {
      case 'health_check': return 'bg-blue-400/10';
      case 'report': return 'bg-cyan-400/10';
      case 'cron_job': return 'bg-emerald-400/10';
      default: return 'bg-gray-400/10';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw size={24} className="animate-spin text-blue-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className={`rounded-xl p-8 border max-w-md text-center ${isDark ? 'bg-[#0d1220] border-red-500/20' : 'bg-white border-red-200'}`}>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{error}</p>
          <button onClick={fetchData} className="mt-4 px-4 py-2 rounded-lg bg-blue-500 text-white text-sm">Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Automation Engine</h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            {automations.length} automation jobs configured
          </p>
        </div>
        <button onClick={fetchData} className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-white/[0.06] text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}>
          <RefreshCw size={16} />
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Automations', value: automations.length, color: 'text-blue-400' },
          { label: 'Active', value: automations.filter(a => a.status === 'active').length, color: 'text-emerald-400' },
          { label: 'Paused', value: automations.filter(a => a.status === 'paused').length, color: 'text-gray-400' },
          { label: 'Failed', value: automations.filter(a => a.status === 'failed').length, color: 'text-red-400' },
        ].map((item, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className={`rounded-xl p-4 border ${isDark ? 'bg-[#0d1220] border-white/[0.06]' : 'bg-white border-gray-200 shadow-sm'}`}
          >
            <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{item.label}</p>
            <p className={`text-xl font-bold mt-1 ${item.color}`}>{item.value}</p>
          </motion.div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${isDark ? 'bg-white/[0.04]' : 'bg-gray-100'}`}>
          <Search size={14} className={isDark ? 'text-gray-500' : 'text-gray-400'} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search automations..."
            className={`bg-transparent text-sm outline-none w-48 ${isDark ? 'text-white placeholder-gray-500' : 'text-gray-900 placeholder-gray-400'}`}
          />
        </div>
        {['all', 'health_check', 'report', 'cron_job'].map(t => (
          <button key={t} onClick={() => setTypeFilter(t)}
            className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${typeFilter === t ? 'bg-blue-500/10 text-blue-400' : isDark ? 'text-gray-500 hover:bg-white/[0.04]' : 'text-gray-400 hover:bg-gray-100'}`}
          >
            {t === 'all' ? 'All Types' : t.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Automation cards */}
      <div className="space-y-3">
        {filtered.map((auto, i) => {
          const totalRuns = auto.success_count + auto.failure_count;
          const successRate = totalRuns > 0 ? Math.round((auto.success_count / totalRuns) * 100) : 0;

          return (
            <motion.div key={auto.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
              className={`rounded-xl p-5 border transition-colors ${isDark ? 'bg-[#0d1220] border-white/[0.06] hover:border-white/[0.12]' : 'bg-white border-gray-200 shadow-sm hover:border-gray-300'}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg ${typeBg(auto.job_type)}`}>
                    {typeIcon(auto.job_type)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{auto.name}</p>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                        auto.status === 'active' ? 'bg-emerald-400/10 text-emerald-400' :
                        auto.status === 'paused' ? 'bg-yellow-400/10 text-yellow-400' :
                        auto.status === 'failed' ? 'bg-red-400/10 text-red-400' :
                        'bg-gray-400/10 text-gray-400'
                      }`}>
                        {auto.status}
                      </span>
                    </div>
                    <p className={`text-xs mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{auto.description}</p>
                    <div className="flex items-center gap-4 mt-2 text-[10px]">
                      <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>
                        Type: <span className="capitalize">{auto.job_type.replace('_', ' ')}</span>
                      </span>
                      <span className={`font-mono ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        {auto.schedule}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button onClick={() => toggleJob(auto.id, auto.status)}
                    className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-white/[0.06] text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
                  >
                    {auto.status === 'active' ? <Pause size={16} /> : <Play size={16} />}
                  </button>
                </div>
              </div>

              {/* Stats */}
              <div className={`flex items-center gap-6 mt-3 pt-3 border-t ${isDark ? 'border-white/[0.06]' : 'border-gray-100'}`}>
                <div className="flex items-center gap-1.5">
                  <span className={`text-[10px] ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Success:</span>
                  <span className="text-xs text-emerald-400">{auto.success_count}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`text-[10px] ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Failures:</span>
                  <span className="text-xs text-red-400">{auto.failure_count}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`text-[10px] ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Success Rate:</span>
                  <span className="text-xs text-blue-400">{successRate}%</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`text-[10px] ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Last Run:</span>
                  <span className={`text-xs ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                    {auto.last_run ? new Date(auto.last_run).toLocaleString() : 'Never'}
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
