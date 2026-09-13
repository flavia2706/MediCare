import { useMemo } from 'react';
import QRCodeLib from 'qrcode';

interface QRCodeProps {
  value: string;
  size?: number;
}

export default function QRCode({ value, size = 160 }: QRCodeProps) {
  const { matrix, n } = useMemo(() => {
    const qr = QRCodeLib.create(value, {
      errorCorrectionLevel: 'M',
    });
    const size = qr.modules.size;
    const data = qr.modules.data as Uint8Array;
    const cells: boolean[][] = [];
    for (let r = 0; r < size; r++) {
      const row: boolean[] = [];
      for (let c = 0; c < size; c++) {
        row.push(data[r * size + c] === 1);
      }
      cells.push(row);
    }
    return { matrix: cells, n: size };
  }, [value]);

  const cellSize = size / n;
  const radius = cellSize * 0.35;

  type Block = { x: number; y: number; w: number; h: number };

  // Finder pattern positions in a real QR code are always at the same spots.
  // We detect them by looking for the 7x7 finder pattern signature.
  function isFinderCell(r: number, c: number): boolean {
    const inTopLeft = r < 8 && c < 8;
    const inTopRight = r < 8 && c >= n - 8;
    const inBottomLeft = r >= n - 8 && c < 8;
    return inTopLeft || inTopRight || inBottomLeft;
  }

  // Merge adjacent dark cells into continuous rounded rectangles (data area only).
  const visited: boolean[][] = matrix.map((row) => row.map(() => false));
  const blocks: Block[] = [];

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!matrix[r][c] || visited[r][c] || isFinderCell(r, c)) continue;

      let w = 1;
      while (
        c + w < n &&
        matrix[r][c + w] &&
        !visited[r][c + w] &&
        !isFinderCell(r, c + w)
      ) {
        w++;
      }

      let h = 1;
      let canExpand = true;
      while (canExpand && r + h < n) {
        for (let cc = c; cc < c + w; cc++) {
          if (!matrix[r + h][cc] || visited[r + h][cc] || isFinderCell(r + h, cc)) {
            canExpand = false;
            break;
          }
        }
        if (canExpand) h++;
      }

      for (let rr = r; rr < r + h; rr++) {
        for (let cc = c; cc < c + w; cc++) {
          visited[rr][cc] = true;
        }
      }

      blocks.push({
        x: c * cellSize,
        y: r * cellSize,
        w: w * cellSize,
        h: h * cellSize,
      });
    }
  }

  const finderPositions = [
    { r: 0, c: 0 },
    { r: 0, c: n - 7 },
    { r: n - 7, c: 0 },
  ];

  function FinderPattern({ r0, c0 }: { r0: number; c0: number }) {
    const x = c0 * cellSize;
    const y = r0 * cellSize;
    const outerSize = 7 * cellSize;
    const innerSize = 3 * cellSize;
    const innerOffset = 2 * cellSize;
    const cornerR = cellSize * 0.5;

    return (
      <>
        <rect
          x={x}
          y={y}
          width={outerSize}
          height={outerSize}
          rx={cornerR}
          fill="#0f172a"
        />
        <rect
          x={x + cellSize}
          y={y + cellSize}
          width={outerSize - 2 * cellSize}
          height={outerSize - 2 * cellSize}
          rx={cornerR * 0.6}
          fill="white"
        />
        <rect
          x={x + innerOffset}
          y={y + innerOffset}
          width={innerSize}
          height={innerSize}
          rx={cornerR * 0.5}
          fill="#0f172a"
        />
      </>
    );
  }

  return (
    <div
      className="inline-block bg-white rounded-2xl shadow-sm"
      style={{
        padding: size * 0.08,
        width: size + size * 0.16,
        height: size + size * 0.16,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="block"
        shapeRendering="geometricPrecision"
      >
        <rect width={size} height={size} fill="white" />
        {blocks.map((b, i) => (
          <rect
            key={i}
            x={b.x}
            y={b.y}
            width={b.w}
            height={b.h}
            rx={radius}
            ry={radius}
            fill="#0f172a"
          />
        ))}
        {finderPositions.map((fp, i) => (
          <FinderPattern key={i} r0={fp.r} c0={fp.c} />
        ))}
      </svg>
    </div>
  );
}
