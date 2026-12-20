import * as React from "react";

export const useState = React.useState;
export const useEffect = React.useEffect;
export const useRef = React.useRef;
export const useCallback = React.useCallback;
export const useMemo = React.useMemo;

const theme = {
  font: { family: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' },
  fill: { secondary: "#f1ead6" },
  text: { primary: "#1d2a14", secondary: "#5d6b4f" },
  border: { default: "#cdd3b6" },
  radius: { lg: 14 },
};
export const useGrokTheme = (): typeof theme => theme;

export const Page = (p: { title: string; summary?: string; children?: React.ReactNode }): React.JSX.Element => (
  <main className="kit-page">
    <header className="kit-head">
      <h1>{p.title}</h1>
      {p.summary ? <p className="kit-summary">{p.summary}</p> : null}
    </header>
    {p.children}
    <footer className="kit-foot">Koń na mopliku — gra przeglądarkowa. Kod: <a href="https://github.com/NO-poland6/kon-na-mopliku">github.com/NO-poland6/kon-na-mopliku</a></footer>
  </main>
);
export const Section = (p: { heading: string; id?: string; caption?: string; children?: React.ReactNode }): React.JSX.Element => (
  <section className="kit-section" id={p.id}>
    <h2>{p.heading}</h2>
    {p.caption ? <p className="kit-caption">{p.caption}</p> : null}
    {p.children}
  </section>
);
export const Text = (p: { children?: React.ReactNode }): React.JSX.Element => <p className="kit-text">{p.children}</p>;
export const Callout = (p: { children?: React.ReactNode }): React.JSX.Element => <div className="kit-callout">{p.children}</div>;
export const Table = (p: { columns: string[]; rows: string[][]; emphasis?: number; align?: string[] }): React.JSX.Element => (
  <div className="kit-table-wrap">
    <table className="kit-table">
      <thead><tr>{p.columns.map((c, i) => <th key={i} style={{ textAlign: p.align && p.align[i] === "end" ? "right" : "left" }}>{c}</th>)}</tr></thead>
      <tbody>
        {p.rows.map((r, i) => (
          <tr key={i}>{r.map((c, j) => <td key={j} style={{ textAlign: p.align && p.align[j] === "end" ? "right" : "left", fontWeight: p.emphasis === j ? 700 : 400 }}>{c}</td>)}</tr>
        ))}
      </tbody>
    </table>
  </div>
);
export const Button = (p: { label: string; icon?: string; variant?: string; onClick: () => void }): React.JSX.Element => (
  <button type="button" className={"kit-btn" + (p.variant === "quiet" ? " quiet" : "")} onClick={p.onClick}>{p.icon === "play" ? "▶ " : ""}{p.label}</button>
);
export const Input = (p: { label?: string; value: string; onChange: (v: string) => void; placeholder?: string }): React.JSX.Element => (
  <label className="kit-input">
    {p.label ? <span>{p.label}</span> : null}
    <input type="text" value={p.value} placeholder={p.placeholder} maxLength={16} onChange={(e: React.ChangeEvent<HTMLInputElement>) => p.onChange(e.target.value)} />
  </label>
);
export const Image = (p: { src: string; alt: string; ratio?: string | number; width?: number | string; fit?: string; caption?: string }): React.JSX.Element => {
  const u = p.src.replace(/^asset:/, "assets/");
  const ratio = typeof p.ratio === "string" ? p.ratio.replace("/", " / ") : p.ratio;
  return <img src={u} alt={p.alt} draggable={false} style={{ display: "block", width: typeof p.width === "number" ? p.width + "px" : p.width || "100%", maxWidth: "100%", aspectRatio: ratio === undefined ? undefined : String(ratio), objectFit: p.fit === "cover" ? "cover" : "contain" }} />;
};
