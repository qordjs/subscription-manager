import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@astryxdesign/core/reset.css'
import '@astryxdesign/core/astryx.css'
import '@astryxdesign/theme-neutral/theme.css'
import '@astryxdesign/theme-neutral/fonts.css'
import { InternationalizationProvider } from '@astryxdesign/core/i18n'
import { LinkProvider } from '@astryxdesign/core/Link'
import koKR from '@astryxdesign/core/locales/ko-KR.generated.js'
import { Theme } from '@astryxdesign/core/theme'
import { neutralTheme } from '@astryxdesign/theme-neutral/built'
import { BrowserRouter } from 'react-router'
import App from './App.tsx'
import { RouterLink } from './components/RouterLink.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <InternationalizationProvider locale="ko-KR" messages={{ 'ko-KR': koKR }}>
      <Theme theme={neutralTheme}>
        <BrowserRouter>
          <LinkProvider component={RouterLink}>
            <App />
          </LinkProvider>
        </BrowserRouter>
      </Theme>
    </InternationalizationProvider>
  </StrictMode>,
)
