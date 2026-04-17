import { AnalysisResult, generateMoreSwotPoints } from "../lib/gemini";
import { ThumbsUp, ThumbsDown, CheckCircle2, AlertTriangle, ShieldCheck, Zap, Key, Paperclip, Send, X, Plus, Loader2 } from "lucide-react";
import { motion } from "motion/react";
import { useState, useRef, ChangeEvent, useEffect } from "react";

interface ResultsScreenProps {
  decision: string;
  result: AnalysisResult;
  onReset: () => void;
  onRefine: (feedback: string, files: File[]) => void;
}

export function ResultsScreen({ decision, result, onReset, onRefine }: ResultsScreenProps) {
  const [feedbackInput, setFeedbackInput] = useState("");
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setAttachedFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const removeFile = (indexToRemove: number) => {
    setAttachedFiles((prev) => prev.filter((_, index) => index !== indexToRemove));
  };

  const handleSubmitRefinement = () => {
    if (feedbackInput.trim() || attachedFiles.length > 0) {
      onRefine(feedbackInput, attachedFiles);
      setFeedbackInput("");
      setAttachedFiles([]);
    }
  };

  // Ensure fallbacks for potentially undefined arrays returned by AI
  const prosAndCons = result?.prosAndCons || [];
  const optionsAnalyzed = result?.optionsAnalyzed || [];
  const comparisonFeatures = result?.comparisonFeatures || [];

  // Local State for SWOT Interactivity
  const [localSwot, setLocalSwot] = useState(result?.swot || { strengths: [], weaknesses: [], opportunities: [], threats: [] });
  const [loadingCategory, setLoadingCategory] = useState<string | null>(null);

  useEffect(() => {
    setLocalSwot(result?.swot || { strengths: [], weaknesses: [], opportunities: [], threats: [] });
  }, [result]);

  const handleGenerateMoreSwot = async (categoryLabel: string, key: keyof typeof localSwot) => {
    setLoadingCategory(key);
    try {
      const newPoints = await generateMoreSwotPoints(decision, categoryLabel, localSwot[key]);
      if (newPoints && newPoints.length > 0) {
        setLocalSwot(prev => ({
          ...prev,
          [key]: [...(prev[key] || []), ...newPoints]
        }));
      }
    } catch (err) {
      console.error(`Erro ao gerar mais pontos para ${categoryLabel}:`, err);
    } finally {
      setLoadingCategory(null);
    }
  };

  const strengths = localSwot.strengths || [];
  const weaknesses = localSwot.weaknesses || [];
  const opportunities = localSwot.opportunities || [];
  const threats = localSwot.threats || [];

  const swotConfig = [
    { key: 'strengths', label: 'Forças', icon: ShieldCheck, bg: 'bg-[#f0fdf4]', color: 'text-[#166534]', btnBg: 'bg-[#166534]/10', btnHover: 'hover:bg-[#166534]/20', items: strengths },
    { key: 'weaknesses', label: 'Fraquezas', icon: AlertTriangle, bg: 'bg-[#fff7ed]', color: 'text-[#9a3412]', btnBg: 'bg-[#9a3412]/10', btnHover: 'hover:bg-[#9a3412]/20', items: weaknesses },
    { key: 'opportunities', label: 'Oportunidades', icon: Zap, bg: 'bg-[#eff6ff]', color: 'text-[#1e40af]', btnBg: 'bg-[#1e40af]/10', btnHover: 'hover:bg-[#1e40af]/20', items: opportunities },
    { key: 'threats', label: 'Ameaças', icon: Key, bg: 'bg-[#fef2f2]', color: 'text-[#991b1b]', btnBg: 'bg-[#991b1b]/10', btnHover: 'hover:bg-[#991b1b]/20', items: threats }
  ] as const;

  return (
    <div className="flex flex-col w-full h-full pb-10 overflow-y-auto">
      <div className="max-w-[1400px] mx-auto w-full flex flex-col gap-6 p-6 md:p-8">
        
        {/* TOPO: Decisão Atual */}
        <div className="query-bar w-full !mx-0 !mt-0">
          <span className="query-label">Decisão Atual</span>
          <span className="query-text">{decision || ""}</span>
        </div>

        {/* TOPO: Recomendação da IA */}
        <div className="sleek-card border-l-4 border-l-[var(--accent)]">
          <div className="flex items-center gap-2 mb-2">
            <span className="sleek-badge bg-[var(--accent)] bg-opacity-10 text-[var(--accent)]">Veredito Final</span>
            <span className="text-[14px] font-bold text-[var(--text-main)]">Recomendação da IA</span>
          </div>
          <p className="text-[14px] text-[var(--text-muted)] leading-relaxed">
            {result?.conclusion || "Não foi possível gerar uma conclusão clara."}
          </p>
        </div>

        {/* TOPO: Adicionar contexto ou enviar arquivos */}
        <div className="sleek-card overflow-hidden !p-0">
          <div className="p-4 bg-[var(--bg)] border-b border-[var(--border)] flex justify-between items-center">
            <span className="font-bold text-[14px]">Adicionar contexto ou enviar arquivos</span>
            <span className="sleek-badge bg-[var(--accent)] bg-opacity-10 text-[var(--accent)]">Refinamento Interativo</span>
          </div>
          
          <div className="p-6 bg-[var(--card-bg)] flex flex-col gap-3">
            <textarea
              value={feedbackInput}
              onChange={(e) => setFeedbackInput(e.target.value)}
              placeholder="Acha que faltou algo? Adicione novas informações, restrições ou forneça feedback (Ex: O salário da opção A aumenta o peso) e anexe documentos..."
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl p-4 focus:ring-2 focus:ring-[var(--accent)] transition-all resize-none text-[14px] min-h-[80px]"
            />

            {attachedFiles.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-1">
                {attachedFiles.map((file, i) => (
                  <div key={i} className="flex items-center gap-2 bg-[var(--bg)] px-3 py-1.5 rounded border border-[var(--border)] text-[12px] font-medium text-[var(--text-main)]">
                    <span className="truncate max-w-[200px]">{file.name}</span>
                    <button onClick={() => removeFile(i)} className="text-[var(--text-muted)] hover:text-[var(--negative)]">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-between items-center mt-2">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="text-[var(--accent)] hover:text-indigo-600 flex items-center gap-1.5 text-[13px] font-bold transition-colors"
              >
                <Paperclip className="w-4 h-4" /> Anexar arquivo(s)
              </button>
              <input 
                type="file" 
                multiple 
                className="hidden" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept="image/*,application/pdf,text/plain"
              />
              
              <button
                onClick={handleSubmitRefinement}
                disabled={!feedbackInput.trim() && attachedFiles.length === 0}
                className="bg-[var(--accent)] hover:bg-indigo-600 disabled:bg-[var(--border)] disabled:text-[var(--text-muted)] text-white px-5 py-2 rounded-lg text-[13px] font-bold flex items-center gap-2 disabled:cursor-not-allowed transition-all shadow-sm"
              >
                Analisar novamente <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* EM SEGUIDA OS RESULTADOS: Lado a Lado (Prós/Contras | Comparação) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-4">
          
          {/* Esquerda: Prós e Contras Diretos */}
          <div className="sleek-card flex flex-col max-h-[600px]">
            <div className="sleek-card-header shrink-0">
              <span className="sleek-card-title">Prós e Contras Diretos</span>
              <span className="sleek-badge">Análise por IA</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-5 overflow-y-auto pr-2 mt-2 min-h-0">
              {prosAndCons.map((item, index) => {
                const pros = (item.pros || []).slice(0, 6);
                const cons = (item.cons || []).slice(0, 6);
                
                return (
                  <div key={index}>
                    <h3 className="text-[13px] font-bold text-[var(--text-main)] mb-3 pb-2 border-b border-[var(--border)]">
                      {item.optionName || "Opção"}
                    </h3>
                    
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-[11px] font-extrabold text-[var(--positive)] uppercase tracking-wider flex items-center mb-2">
                          <ThumbsUp className="w-3 h-3 mr-1.5" /> Prós
                        </h4>
                        <div className="space-y-1">
                          {pros.length > 0 ? (
                            pros.map((pro, i) => (
                              <div key={i} className="sleek-list-item">
                                <div className="sleek-dot-positive"></div>
                                <span className="text-[var(--text-main)]">{pro}</span>
                              </div>
                            ))
                          ) : (
                            <div className="text-[12px] text-[var(--text-muted)] italic">Nenhum pró listado.</div>
                          )}
                        </div>
                      </div>

                      <div>
                        <h4 className="text-[11px] font-extrabold text-[var(--negative)] uppercase tracking-wider flex items-center mb-2">
                          <ThumbsDown className="w-3 h-3 mr-1.5" /> Contras
                        </h4>
                        <div className="space-y-1">
                          {cons.length > 0 ? (
                            cons.map((con, i) => (
                              <div key={i} className="sleek-list-item">
                                <div className="sleek-dot-negative"></div>
                                <span className="text-[var(--text-main)]">{con}</span>
                              </div>
                            ))
                          ) : (
                            <div className="text-[12px] text-[var(--text-muted)] italic">Nenhum contra listado.</div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Direita: Comparação Lado a Lado */}
          <div className="sleek-card flex flex-col max-h-[600px]">
            <div className="sleek-card-header shrink-0">
              <span className="sleek-card-title">Comparação Lado a Lado</span>
              <div className="text-right">
                <div className="text-[24px] font-bold text-[var(--accent)]">{result?.score ? result.score.toFixed(1) : "—"}</div>
                <div className="text-[11px] text-[var(--text-muted)]">Confiança da IA</div>
              </div>
            </div>
            
            <div className="overflow-x-auto overflow-y-auto flex-1 mt-2 min-h-0">
              <table className="sleek-table w-full">
                <thead className="sticky top-0 bg-[var(--card-bg)] z-10 shadow-sm outline outline-1 outline-[rgba(0,0,0,0.05)]">
                  <tr>
                    <th className="bg-[var(--card-bg)]">Critérios</th>
                    {optionsAnalyzed.map((opt, i) => (
                      <th key={i} className="bg-[var(--card-bg)]">{opt}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {comparisonFeatures.slice(0, 8).map((feat, i) => {
                    const values = feat.values || [];
                    
                    return (
                      <tr key={i}>
                        <td className="font-semibold">{feat.featureName || "Critério"}</td>
                        {optionsAnalyzed.map((opt, j) => {
                          return (
                            <td key={j}>
                              {values[j] || "N/D"}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* EM SEGUIDA: Estrutura SWOT (Largura Total) */}
        <div className="sleek-card flex flex-col">
          <div className="sleek-card-header shrink-0 mb-4">
            <span className="sleek-card-title">Estrutura SWOT</span>
          </div>
          <div className="grid grid-cols-1 gap-4 mt-2">
            {swotConfig.map(({ key, label, icon: Icon, bg, color, btnBg, btnHover, items }) => (
              <div key={key} className={`sleek-swot-box ${bg} p-4 sm:p-5 rounded-xl border border-[rgba(0,0,0,0.03)]`}>
                <div className="flex flex-col sm:flex-row gap-5 justify-between w-full h-full">
                  <div className="flex-1">
                     <div className={`sleek-swot-label ${color} flex items-center mb-3 text-[14px] font-bold`}>
                       <Icon className="w-4 h-4 mr-1.5"/> {label}
                     </div>
                     <div className={`text-[13px] ${color} opacity-90 leading-relaxed space-y-2`}>
                      {items.length > 0 
                        ? items.map((s, i) => <div key={i} className="flex items-start"><span className="mr-2 mt-0.5 opacity-60">•</span> <span className="flex-1">{s}</span></div>)
                        : <div className="italic opacity-60">Nenhum ponto.</div>}
                     </div>
                  </div>
                  <div className="shrink-0 sm:self-center mt-2 sm:mt-0">
                     <button 
                        onClick={() => handleGenerateMoreSwot(label, key as any)}
                        disabled={loadingCategory === key}
                        className={`${btnBg} ${btnHover} ${color} transition-colors py-2 px-4 rounded-lg text-[13px] font-bold flex items-center justify-center gap-2 disabled:opacity-50 w-full sm:w-auto`}
                     >
                        {loadingCategory === key ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                        Gerar mais pontos
                     </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
