# State Management

## Phân loại → Chọn đúng tool

| Loại | Ví dụ | Tool |
|:---|:---|:---|
| **Local UI** | isOpen, inputValue | `useState` / `ref` |
| **Shared UI** | theme, sidebar | Zustand / Context |
| **Server State** | users list, orders | React Query / SWR ✅ |
| **URL State** | filters, pagination | `useSearchParams` |
| **Form State** | form values | React Hook Form |

**Rule**: KHÔNG dùng global store cho server state. KHÔNG dùng Redux cho API data.

## Server State — React Query

```typescript
// Service: API thuần
const getUsers = (params) => apiClient.get('/users', { params });

// Hook: React Query
function useUsers(params) {
  return useQuery({ queryKey: ['users', params], queryFn: () => getUsers(params), staleTime: 5*60*1000 });
}

// Mutation + invalidation
function useCreateUser() {
  return useMutation({ mutationFn: createUser, onSuccess: () => queryClient.invalidateQueries(['users']) });
}
```

## Client State — Zustand

```typescript
const useUIStore = create(persist((set) => ({
  theme: 'light',
  toggleTheme: () => set(s => ({ theme: s.theme === 'light' ? 'dark' : 'light' })),
}), { name: 'ui-store' }));

// ✅ Select specific state → tránh re-render thừa
const theme = useUIStore(s => s.theme);
```

## Decision Tree

```
1 component? → useState
API data?    → React Query ✅
Parent-child ≤2? → Props
Cần persist? → Zustand + persist
Thay đổi nhiều? → Zustand
Ít thay đổi? → Context
```

## ❌ Anti-patterns

Không: Global store cho mọi thứ | Server state trong Redux | Derived state stored (dùng useMemo) | useEffect sync state | Store quá lớn
