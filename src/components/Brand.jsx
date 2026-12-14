import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'
import { APP_NAME } from '../config.js'

export default function Brand({ to = '/' }) {
  return (
    <Link to={to} className="brand">
      <span className="brand-mark"><Icon name="logo" size={18} /></span>
      <span>{APP_NAME}</span>
    </Link>
  )
}
