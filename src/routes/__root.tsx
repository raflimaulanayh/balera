import { createRootRoute, Outlet, useRouterState } from '@tanstack/react-router'
import { MotionConfig, motion } from 'motion/react'
import { Toaster } from 'sonner'
import { AppShell } from '../components/AppShell'
import { useTheme } from '../theme'

function PageTransition() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 14, filter: 'blur(4px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <Outlet />
    </motion.div>
  )
}

function RootLayout() {
  const { dark } = useTheme()
  return (
    <MotionConfig reducedMotion="user">
      <AppShell>
        <Toaster
          theme={dark ? 'dark' : 'light'}
          position="bottom-right"
          richColors
          closeButton
          mobileOffset={{ bottom: 'calc(5rem + env(safe-area-inset-bottom))' }}
        />
        <PageTransition />
      </AppShell>
    </MotionConfig>
  )
}

export const Route = createRootRoute({
  component: RootLayout,
})
