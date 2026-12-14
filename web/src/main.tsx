import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@astryxdesign/core/reset.css'
import '@astryxdesign/core/astryx.css'
import { InternationalizationProvider } from '@astryxdesign/core/i18n'
import { LinkProvider } from '@astryxdesign/core/Link'
import koKR from '@astryxdesign/core/locales/ko-KR.generated.js'
import { Theme } from '@astryxdesign/core/theme'
import { BrowserRouter } from 'react-router'
import App from './App.tsx'
import { defaultThemeSlug, themes } from './astryx-themes.ts'
import { RouterLink } from './components/RouterLink.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <InternationalizationProvider locale="ko-KR" messages={{ 'ko-KR': koKR }}>
      <Theme theme={themes[defaultThemeSlug]}>
        <BrowserRouter>
          <LinkProvider component={RouterLink}>
            <App />
          </LinkProvider>
        </BrowserRouter>
      </Theme>
    </InternationalizationProvider>
  </StrictMode>,
)
