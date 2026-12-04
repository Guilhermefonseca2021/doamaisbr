"use client";

type Section = { id: string; title: string };

type LegalDocumentProps = {
  title: string;
  subtitle?: string;
  sections: Section[];
  children: React.ReactNode;
  lastUpdated: string;
  printLabel?: string;
};

export function LegalDocument({ title, subtitle, sections, children, lastUpdated, printLabel = "Imprimir documento" }: LegalDocumentProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      <main className="mx-auto min-h-[70vh] max-w-4xl px-6 py-16 lg:px-10">
        <header className="mb-12">
          <h1 className="text-4xl font-bold text-[#18332c]">{title}</h1>
          {subtitle && <p className="mt-3 text-lg leading-8 text-[#60716b]">{subtitle}</p>}
          <div className="mt-8 flex items-center gap-4 text-sm text-[#60716b]">
            <span className="font-semibold">Última atualização:</span>
            <span>{lastUpdated}</span>
            <button
              type="button"
              onClick={handlePrint}
              className="ml-auto inline-flex items-center gap-2 rounded-full border border-[#18332c]/15 px-5 py-2 font-semibold text-[#18332c] hover:bg-[#f7f8f5] transition"
            >
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M17 17h2A2 2 0 0 0 19 15V7H2V6a2 2 0 0 1 2-2h6.5l2 2H15a2 2 0 0 0 2 2z" />
                <path d="M17 17h2A2 2 0 0 0 19 15V7H2V6a2 2 0 0 1 2-2h6.5l2 2H15a2 2 0 0 0 2 2z" />
              </svg>
              {printLabel}
            </button>
          </div>
        </header>

        {sections.length > 0 && (
          <nav className="mb-10 rounded-xl border border-emerald-950/10 bg-[#f7f8f5] p-6" aria-label="Sumário">
            <h3 className="text-sm font-semibold text-[#18332c] mb-4">Sumário</h3>
            <ol className="grid gap-2 text-sm leading-6 text-[#60716b] list-decimal list-inside">
              {sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="hover:text-emerald-700 hover:underline transition"
                  >
                    {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        <article className="prose prose-lg max-w-none text-[#18332c] leading-relaxed">
          {children}
        </article>

        <footer className="mt-16 pt-8 border-t border-emerald-950/10 text-xs text-[#60716b] text-center">
          <p>Documento institucional. Consulte a versão mais recente desta página antes de qualquer decisão.</p>
        </footer>
      </main>

      <style jsx>{`
        .prose h2 {
          font-size: 1.25rem;
          font-weight: 700;
          color: #18332c;
          margin-top: 1.75rem;
          margin-bottom: 0.75rem;
          padding-bottom: 0.25rem;
          border-bottom: 1px solid #e8ede7;
        }
        .prose h3 {
          font-size: 1rem;
          font-weight: 600;
          color: #18332c;
          margin-top: 1.5rem;
          margin-bottom: 0.5rem;
        }
        .prose p {
          margin-bottom: 1rem;
        }
        .prose ul, .prose ol {
          margin-bottom: 1rem;
          padding-left: 1.5rem;
        }
        .prose li {
          margin-bottom: 0.5rem;
        }
        .prose strong {
          color: #18332c;
        }
        .prose a {
          color: #18332c;
          text-decoration: underline;
        }
      `}</style>
    </>
  );
}
