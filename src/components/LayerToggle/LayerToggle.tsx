interface LayerToggleProps {
  label: string
  checked: boolean
  onChange: () => void
}

export function LayerToggle({ label, checked, onChange }: LayerToggleProps) {
  return (
    <label className="layer-toggle">
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span>{label}</span>
    </label>
  )
}
