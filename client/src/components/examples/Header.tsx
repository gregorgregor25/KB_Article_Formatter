import Header from '../Header'
import { ThemeProvider } from '../ThemeProvider'

export default function HeaderExample() {
  return (
    <ThemeProvider defaultTheme="dark">
      <div className="bg-background">
        <Header />
      </div>
    </ThemeProvider>
  )
}