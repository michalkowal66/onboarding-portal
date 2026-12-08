import { BookOpenCheckIcon, HistoryIcon, KeyRoundIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, SearchIcon, UsersIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useMe } from '@/api/auth'
import { type User, type UserRole, roleLabels } from '@/api/types'
import { useUsers } from '@/api/users'
import { PageHeader } from '@/components/layout/PageHeader'
import { Pagination } from '@/components/Pagination'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { useListParams } from '@/hooks/use-list-params'
import { formatDate } from '@/lib/format'
import { forms } from '@/lib/plural'
import { usePageTitle } from '@/hooks/use-page-title'
import { AssignCoursesDialog } from './AssignCoursesDialog'
import { ResetPasswordDialog } from './ResetPasswordDialog'
import { UserAttemptsDialog } from './UserAttemptsDialog'
import { UserFormDialog } from './UserFormDialog'

type RoleFilter = UserRole | 'all'
const roleFilterItems = [
  { value: 'all', label: 'Wszystkie role' },
  ...Object.entries(roleLabels).map(([value, label]) => ({ value, label })),
]

export function UsersPage() {
  usePageTitle('Użytkownicy')
  const { data: me } = useMe()
  const { page, values, setPage, update } = useListParams(['szukaj', 'rola'] as const)
  const role = (values.rola || 'all') as RoleFilter
  const [search, setSearch] = useState(values.szukaj)
  const debouncedSearch = useDebouncedValue(search.trim())
  useEffect(() => {
    if (debouncedSearch !== values.szukaj) update({ szukaj: debouncedSearch })
    // update zmienia adres – reagujemy tylko na zmianę wpisanej frazy
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])
  const users = useUsers({ search: values.szukaj || undefined, role: role === 'all' ? undefined : role, page })
  const rows = users.data?.items

  const [formOpen, setFormOpen] = useState(false)
  const [editedUser, setEditedUser] = useState<User>()
  const [resetUser, setResetUser] = useState<User>()
  const [assignUser, setAssignUser] = useState<User>()
  const [historyUser, setHistoryUser] = useState<User>()

  const openCreate = () => {
    setEditedUser(undefined)
    setFormOpen(true)
  }
  const openEdit = (user: User) => {
    setEditedUser(user)
    setFormOpen(true)
  }

  return (
    <>
      <PageHeader
        title="Użytkownicy"
        description="Konta pracowników i administratorów."
        actions={
          <Button onClick={openCreate}>
            <PlusIcon />
            Dodaj użytkownika
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Szukaj po imieniu, nazwisku lub e-mailu…"
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Szukaj użytkowników"
          />
        </div>
        <Select items={roleFilterItems} value={role} onValueChange={(v) => update({ rola: !v || v === 'all' ? '' : v })}>
          <SelectTrigger className="w-full sm:w-48" aria-label="Filtr roli">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {roleFilterItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nazwisko i imię</TableHead>
              <TableHead className="hidden md:table-cell">E-mail</TableHead>
              <TableHead>Rola</TableHead>
              <TableHead className="hidden sm:table-cell">Status</TableHead>
              <TableHead className="hidden lg:table-cell">Utworzono</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Akcje</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.isPending &&
              Array.from({ length: 4 }, (_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={6}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              ))}

            {users.isError && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-destructive">
                  Nie udało się pobrać listy użytkowników.
                </TableCell>
              </TableRow>
            )}

            {rows?.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  <UsersIcon className="mx-auto mb-2 size-6" />
                  Brak użytkowników spełniających kryteria.
                </TableCell>
              </TableRow>
            )}

            {rows?.map((user) => (
              <TableRow key={user.id} className={user.isActive ? undefined : 'text-muted-foreground'}>
                <TableCell>
                  <div className="font-medium">
                    {user.lastName} {user.firstName}
                  </div>
                  <div className="text-xs text-muted-foreground md:hidden">{user.email}</div>
                </TableCell>
                <TableCell className="hidden md:table-cell">{user.email}</TableCell>
                <TableCell>
                  <Badge variant={user.role === 'Admin' ? 'default' : 'secondary'}>{roleLabels[user.role]}</Badge>
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  {!user.isActive ? (
                    <Badge variant="outline">Nieaktywne</Badge>
                  ) : user.mustChangePassword ? (
                    <Badge variant="outline">Hasło tymczasowe</Badge>
                  ) : (
                    <Badge variant="outline" className="border-emerald-600/40 text-emerald-700">
                      Aktywne
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="hidden lg:table-cell">{formatDate(user.createdAt)}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={`Akcje: ${user.email}`} />}>
                      <MoreHorizontalIcon />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openEdit(user)}>
                        <PencilIcon />
                        Edytuj
                      </DropdownMenuItem>
                      {user.role === 'Learner' && (
                        <DropdownMenuItem onClick={() => setAssignUser(user)}>
                          <BookOpenCheckIcon />
                          Przypisz kursy
                        </DropdownMenuItem>
                      )}
                      {user.role === 'Learner' && (
                        <DropdownMenuItem onClick={() => setHistoryUser(user)}>
                          <HistoryIcon />
                          Historia wyników
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem onClick={() => setResetUser(user)}>
                        <KeyRoundIcon />
                        Resetuj hasło
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {users.data && (
        <Pagination
          page={users.data.page}
          totalPages={users.data.totalPages}
          totalCount={users.data.totalCount}
          onPageChange={setPage}
          noun={forms.user}
        />
      )}

      <UserFormDialog open={formOpen} onOpenChange={setFormOpen} user={editedUser} currentUserId={me?.id} />
      <UserAttemptsDialog user={historyUser} onOpenChange={(open) => !open && setHistoryUser(undefined)} />
      <AssignCoursesDialog user={assignUser} onOpenChange={(open) => !open && setAssignUser(undefined)} />
      <ResetPasswordDialog user={resetUser} onOpenChange={(open) => !open && setResetUser(undefined)} />
    </>
  )
}
