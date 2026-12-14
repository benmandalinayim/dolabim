import { NavLink } from 'react-router'

const LINKS = [
  { to: '/dolap', label: 'Dolabım' },
  { to: '/ekle', label: '+ Ekle' },
  { to: '/kombin', label: 'Kombin' },
  { to: '/takvim', label: 'Takvim' },
]

export function BottomNav() {
  return (
    <nav className="bottom-nav">
      {LINKS.map((l) => (
        <NavLink key={l.to} to={l.to} className={({ isActive }) => (isActive ? 'active' : undefined)}>
          {l.label}
        </NavLink>
      ))}
    </nav>
  )
}
