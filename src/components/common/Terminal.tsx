import { useEffect, useRef, useCallback } from "react";
import { Terminal as XTerm } from "xterm";
import { FitAddon } from "xterm-addon-fit";
import { WebLinksAddon } from "xterm-addon-web-links";
import "xterm/css/xterm.css";

interface Props {
  sessionId: string;
  onCommand?: (cmd: string) => void;
  fontSize?: number;
}

export default function TerminalPane({ sessionId, onCommand, fontSize = 13 }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const xtermRef     = useRef<XTerm | null>(null);
  const fitAddonRef  = useRef<FitAddon | null>(null);
  const lineRef      = useRef<string>("");

  const write = useCallback((data: string) => {
    xtermRef.current?.write(data);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    const term = new XTerm({
      theme: {
        background:   "#000000",
        foreground:   "#e0e0e0",
        cursor:       "#DC143C",
        cursorAccent: "#000",
        black:        "#1a1a1a",
        red:          "#DC143C",
        green:        "#22c55e",
        yellow:       "#F59E0B",
        blue:         "#60a5fa",
        magenta:      "#a78bfa",
        cyan:         "#22d3ee",
        white:        "#e0e0e0",
        brightRed:    "#FF1744",
      },
      fontFamily: '"JetBrains Mono", "Fira Code", monospace',
      fontSize,
      lineHeight: 1.5,
      cursorBlink: true,
      cursorStyle: "block",
      allowTransparency: true,
      scrollback: 5000,
    });

    const fitAddon  = new FitAddon();
    const linksAddon = new WebLinksAddon();
    term.loadAddon(fitAddon);
    term.loadAddon(linksAddon);
    term.open(containerRef.current);
    fitAddon.fit();

    xtermRef.current   = term;
    fitAddonRef.current = fitAddon;

    // Initial prompt
    term.write(`\x1b[1;31m[*]\x1b[0m Session \x1b[31m${sessionId}\x1b[0m — interactive shell\r\n`);
    term.write(`\x1b[31msliver\x1b[0m (\x1b[31m${sessionId.slice(0, 8)}\x1b[0m) \x1b[31m>\x1b[0m `);

    // Handle keyboard input
    term.onKey(({ key, domEvent }) => {
      const printable = !domEvent.altKey && !domEvent.ctrlKey && !domEvent.metaKey;

      if (domEvent.key === "Enter") {
        const cmd = lineRef.current;
        lineRef.current = "";
        term.write("\r\n");
        if (cmd.trim() && onCommand) {
          onCommand(cmd);
        }
        term.write(`\x1b[31msliver\x1b[0m (\x1b[31m${sessionId.slice(0, 8)}\x1b[0m) \x1b[31m>\x1b[0m `);
      } else if (domEvent.key === "Backspace") {
        if (lineRef.current.length > 0) {
          lineRef.current = lineRef.current.slice(0, -1);
          term.write("\b \b");
        }
      } else if (printable) {
        lineRef.current += key;
        term.write(key);
      }
    });

    // Resize observer
    const ro = new ResizeObserver(() => fitAddon.fit());
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      term.dispose();
      xtermRef.current    = null;
      fitAddonRef.current = null;
    };
  }, [sessionId, fontSize, onCommand]);

  // Expose write method via ref attachment for parent usage
  (containerRef as unknown as { writeToTerm?: (s: string) => void }).writeToTerm = write;

  return (
    <div
      ref={containerRef}
      className="w-full h-full"
      style={{ background: "#000", borderRadius: 4 }}
    />
  );
}
