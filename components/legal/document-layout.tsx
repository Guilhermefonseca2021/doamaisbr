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
      <main className="mx-auto min-h-[70vh] max-w-3xl px-6 py-16 lg:px-10">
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

        <article className="prose max-w-none text-[#33463f]">
          {children}
        </article>

        <footer className="mt-16 pt-8 border-t border-emerald-950/10 text-xs text-[#60716b] text-center">
          <p>Documento institucional. Consulte a versão mais recente desta página antes de qualquer decisão.</p>
        </footer>
      </main>

      <style jsx>{`
        .prose section {
          scroll-margin-top: 7rem;
          padding: 1.75rem 0;
          border-bottom: 1px solid #e8ede7;
        }
        .prose section:first-child { padding-top: 0.5rem; }
        .prose section:last-child { border-bottom: 0; }
        .prose h2 {
          font-size: 1.35rem;
          line-height: 1.35;
          font-weight: 800;
          letter-spacing: -0.01em;
          color: #18332c;
          margin: 0 0 1rem;
        }
        .prose h3 {
          font-size: 1.05rem;
          font-weight: 700;
          color: #18332c;
          margin: 1.5rem 0 0.5rem;
        }
        .prose p {
          font-size: 1.02rem;
          line-height: 1.85;
          margin: 0 0 1.1rem;
          text-align: justify;
          hyphens: auto;
        }
        .prose ul, .prose ol {
          margin: 0.25rem 0 1.25rem;
          padding-left: 1.4rem;
        }
        .prose ul { list-style: disc; }
        .prose ol { list-style: decimal; }
        .prose li {
          font-size: 1.02rem;
          line-height: 1.75;
          margin-bottom: 0.45rem;
          padding-left: 0.25rem;
        }
        .prose li::marker { color: #ef8e61; font-weight: 700; }
        .prose strong { color: #18332c; font-weight: 700; }
        .prose a {
          color: #047857;
          font-weight: 600;
          text-decoration: underline;
          text-underline-offset: 3px;
        }
        @media (max-width: 640px) {
          .prose p, .prose li { font-size: 1rem; line-height: 1.8; }
          .prose p { text-align: left; }
        }
      `}</style>
    </>
  );
}
