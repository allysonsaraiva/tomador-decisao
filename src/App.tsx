/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, FormEvent, useRef, ChangeEvent } from "react";
import { Scale, ArrowRight, AlertCircle, X, Paperclip } from "lucide-react";
import { analyzeDecision, AnalysisResult, fileToBase64 } from "./lib/gemini";
import { LoadingScreen } from "./components/LoadingScreen";
import { ResultsScreen } from "./components/ResultsScreen";

type AppState = "idle" | "loading" | "results";

export default function App() {
  const [appState, setAppState] = useState<AppState>("idle");
  const [decisionInput, setDecisionInput] = useState("");
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setAttachedFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const removeFile = (indexToRemove: number) => {
    setAttachedFiles((prev) => prev.filter((_, index) => index !== indexToRemove));
  };

  const handleAnalyze = async (e: FormEvent) => {
    e.preventDefault();
    if (!decisionInput.trim() && attachedFiles.length === 0) return;

    setAppState("loading");
    setError(null);

    try {
      const fileParts = await Promise.all(
        attachedFiles.map(async (f) => ({
          inlineData: {
            data: await fileToBase64(f),
            mimeType: f.type,
          },
        }))
      );

      const result = await analyzeDecision(decisionInput, "", fileParts);
      setAnalysis(result);
      setAppState("results");
    } catch (err: any) {
      console.error("Decision analysis failed", err);
      setError(err.message || "Ocorreu um erro ao analisar sua decisão.");
      setAppState("idle");
    }
  };

  const handleRefine = async (feedback: string, files: File[]) => {
    setAppState("loading");
    setError(null);
    try {
      const fileParts = await Promise.all(
        files.map(async (f) => ({
          inlineData: {
            data: await fileToBase64(f),
            mimeType: f.type,
          },
        }))
      );
      
      const result = await analyzeDecision(decisionInput, feedback, fileParts);
      setAnalysis(result);
      setAppState("results");
    } catch (err: any) {
      console.error("Refinamento falhou", err);
      setError(err.message || "Ocorreu um erro ao atualizar os resultados.");
      setAppState("results");
    }
  };

  const resetApp = () => {
    setDecisionInput("");
    setAttachedFiles([]);
    setAnalysis(null);
    setAppState("idle");
  };

  return (
    <div className="min-h-screen flex flex-col font-sans">
      <header className="h-[64px] bg-[var(--card-bg)] border-b border-[var(--border)] flex items-center justify-between px-8 shrink-0">
        <div className="flex items-center gap-2 cursor-pointer" onClick={resetApp}>
          <div className="text-[20px] font-extrabold tracking-[-0.5px] text-[var(--accent)] flex items-center gap-2">
            The<span className="text-[var(--text-main)] font-extrabold">Tiebreaker</span>
          </div>
        </div>
        {appState !== "idle" && (
          <div className="flex gap-3 items-center">
            <button
              onClick={resetApp}
              className="text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
            >
              New Decision
            </button>
            <div className="h-8 w-8 rounded-full bg-[#ddd]"></div>
          </div>
        )}
      </header>

      <main className="flex-1 flex flex-col w-full bg-[var(--bg)] relative">
        {error && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-2xl mx-auto bg-red-50 border border-red-200 text-[var(--negative)] px-4 py-3 rounded-lg flex items-start gap-3 z-50 shadow-md">
            <AlertCircle className="w-5 h-5 text-[var(--negative)] shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium">{error}</p>
            </div>
            <button onClick={() => setError(null)} className="text-[var(--negative)] hover:opacity-70 mt-0.5">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {appState === "idle" && (
          <div className="max-w-3xl w-full mx-auto py-12 md:py-24 px-8">
            <div className="text-center mb-10">
              <h1 className="text-4xl md:text-5xl font-['Inter'] font-extrabold text-[var(--text-main)] leading-tight mb-6 tracking-tight">
                Pare de pensar demais.<br />
                <span className="text-[var(--accent)]">Comece a decidir.</span>
              </h1>
              <p className="text-lg text-[var(--text-muted)] max-w-xl mx-auto font-medium">
                Diga-nos qual é o seu dilema. Vamos dividi-lo em prós e contras, comparar suas opções e fornecer uma análise SWOT clara para que você tome a decisão certa.
              </p>
            </div>

            <form onSubmit={handleAnalyze} className="relative z-10 max-w-2xl mx-auto group">
              <div className="absolute -inset-1 bg-[var(--accent-soft)] rounded-xl blur opacity-50 group-focus-within:opacity-100 transition duration-1000 group-hover:duration-200"></div>
              <div className="relative sleek-card p-0 shadow-lg !border-[var(--accent)] border-opacity-20 overflow-hidden flex flex-col">
                <textarea
                  value={decisionInput}
                  onChange={(e) => setDecisionInput(e.target.value)}
                  placeholder="ex: Devo aceitar o cargo de Líder Sênior na startup ou continuar na gigante de tecnologia?"
                  className="w-full resize-none p-6 text-[16px] font-medium bg-transparent border-none focus:ring-0 text-[var(--text-main)] placeholder-[var(--text-muted)] min-h-[160px] md:min-h-[160px] pb-3"
                  autoFocus
                />

                {attachedFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2 px-6 pb-4">
                    {attachedFiles.map((file, i) => (
                      <div key={i} className="flex items-center gap-2 bg-[var(--bg)] px-3 py-1.5 rounded border border-[var(--border)] text-[12px] font-medium text-[var(--text-main)]">
                        <span className="truncate max-w-[200px]">{file.name}</span>
                        <button type="button" onClick={() => removeFile(i)} className="text-[var(--text-muted)] hover:text-[var(--negative)]">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                
                <div className="bg-[var(--bg)] border-t border-[var(--border)] p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4 px-2">
                    <span className="text-xs text-[var(--text-muted)] font-medium">
                      {decisionInput.length} caracteres
                    </span>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-[var(--accent)] hover:text-indigo-600 flex items-center gap-1.5 text-[13px] font-bold transition-colors"
                    >
                      <Paperclip className="w-4 h-4" /> Anexar
                    </button>
                    <input 
                      type="file" 
                      multiple 
                      className="hidden" 
                      ref={fileInputRef} 
                      onChange={handleFileChange} 
                      accept="image/*,application/pdf,text/plain"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!decisionInput.trim() && attachedFiles.length === 0}
                    className="bg-[var(--accent)] hover:bg-indigo-600 disabled:bg-[var(--border)] disabled:text-[var(--text-muted)] text-white font-medium py-2.5 px-5 rounded-lg flex items-center gap-2 transition-all shadow-sm disabled:cursor-not-allowed"
                  >
                    Desempatar <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {appState === "loading" && <LoadingScreen />}

        {appState === "results" && analysis && (
          <ResultsScreen 
            decision={decisionInput} 
            result={analysis} 
            onReset={resetApp}
            onRefine={handleRefine}
          />
        )}
      </main>
    </div>
  );
}
