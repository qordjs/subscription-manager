import type { CSSProperties } from 'react'
import { Grid } from '@astryxdesign/core/Grid'
import { VStack } from '@astryxdesign/core/VStack'
import type { DailyPaymentSummary, TimelineDay } from '../utils/subscriptionSchedule'

interface PaymentTimelineBarProps {
  summary: DailyPaymentSummary
}

const BAR_RADIUS = 'calc(var(--radius-inner) / 3)'

function getBarStyle(day: TimelineDay): CSSProperties {
  switch (day.kind) {
    case 'past':
      return {
        height: 18,
        borderRadius: BAR_RADIUS,
        backgroundColor: 'var(--color-on-dark)',
        opacity: 0.55,
      }
    case 'upcoming':
      return {
        height: 18,
        borderRadius: BAR_RADIUS,
        backgroundColor: 'var(--color-on-dark)',
      }
    case 'today-empty':
      return {
        height: 11,
        borderRadius: BAR_RADIUS,
        backgroundColor: 'var(--color-data-orange-2)',
      }
    case 'today-payment':
      return {
        height: 24,
        borderRadius: BAR_RADIUS,
        backgroundColor: 'var(--color-data-orange-2)',
      }
    case 'empty':
      return {
        height: 5,
        borderRadius: BAR_RADIUS,
        backgroundColor: 'var(--color-on-dark)',
        opacity: 0.24,
      }
  }
}

/** 1일부터 말일까지의 결제 분포와 오늘 위치를 보여 주는 막대 */
export function PaymentTimelineBar({ summary }: PaymentTimelineBarProps) {
  return (
    <VStack role="img" aria-label={summary.ariaLabel} width="100%">
      <Grid columns={summary.days.length} columnGap={0.5} align="end" height={32} width="100%">
        {summary.days.map((day) =>
          day.kind === 'today-payment' ? (
            <VStack key={day.date} gap={0.5} hAlign="stretch" aria-hidden="true">
              <VStack
                width={4}
                height={4}
                style={{
                  alignSelf: 'center',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: 'var(--color-on-dark)',
                }}
              />
              <VStack width="100%" style={getBarStyle(day)} />
            </VStack>
          ) : (
            <VStack key={day.date} width="100%" style={getBarStyle(day)} aria-hidden="true" />
          ),
        )}
      </Grid>
    </VStack>
  )
}
