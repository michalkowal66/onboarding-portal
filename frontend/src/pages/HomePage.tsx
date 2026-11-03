import { useHealth } from '@/api/health'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function HomePage() {
  const health = useHealth()

  return (
    <div className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Platforma szkoleń wdrożeniowych</CardTitle>
          <CardDescription>Szkielet aplikacji – status połączenia z API.</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center gap-2 text-sm">
          API:
          {health.isPending ? (
            <Badge variant="secondary">sprawdzanie…</Badge>
          ) : health.data?.database ? (
            <Badge>działa</Badge>
          ) : (
            <Badge variant="destructive">brak połączenia</Badge>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
