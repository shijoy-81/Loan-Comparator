export default function DonutChart({ matches, mismatches, na, total }) {
  if (total === 0) return null;

  const r = 52, cx = 68, cy = 68;
  const C = 2 * Math.PI * r;
  const pm = matches / total, pmm = mismatches / total, pna = na / total;
  const sm = C * pm, smm = C * pmm, sna = C * pna;
  const om = C * 0.25;
  const omm = om - sm;
  const ona = omm - smm;

  function seg(d, offset, color) {
    return (
      <circle
        cx={cx} cy={cy} r={r}
        fill="none" stroke={color} strokeWidth={16}
        strokeDasharray={`${d.toFixed(1)} ${C.toFixed(1)}`}
        strokeDashoffset={offset.toFixed(1)}
      />
    );
  }

  return (
    <svg width="136" height="136" viewBox="0 0 136 136">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#EEECEB" strokeWidth={16} />
      {seg(sm,  om,  "#0F9B6E")}
      {seg(smm, omm, "#D93649")}
      {seg(sna, ona, "#9EA8BB")}
      <text x={cx} y={cy - 5}  textAnchor="middle" fontSize={17} fontWeight={800} fill="#1A1F36" fontFamily="Inter, sans-serif">
        {Math.round(pm * 100)}%
      </text>
      <text x={cx} y={cy + 13} textAnchor="middle" fontSize={9}  fill="#9BA8BF">
        Match Rate
      </text>
    </svg>
  );
}
