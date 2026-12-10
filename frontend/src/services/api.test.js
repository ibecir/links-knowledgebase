import { describe, expect, it, vi } from 'vitest'
import { useUserStore } from '../context/userStore'
import {
  ApiError,
  addTeamMember,
  createLink,
  createShare,
  createTeam,
  deleteLink,
  deleteShare,
  deleteTeam,
  getHealth,
  listLinks,
  listShares,
  listTeams,
  removeTeamMember,
  renameTeam,
  signIn,
  updateLink,
  updateShare,
} from './api'

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('api', () => {
  it('returns the JSON body on success', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { status: 'ok', database: 'ok' }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(getHealth()).resolves.toEqual({ status: 'ok', database: 'ok' })
    expect(fetchMock).toHaveBeenCalledWith('http://api.test/api/health', expect.any(Object))
  })

  it('throws an ApiError with the detail and status on a non-2xx response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(404, { detail: 'Not Found' })))

    const error = await getHealth().catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.message).toBe('Not Found')
    expect(error.status).toBe(404)
  })

  it('falls back to a generic message when the error body has no detail', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(503, { status: 'error', database: 'unavailable' })))

    const error = await getHealth().catch((e) => e)
    expect(error.message).toBe('Request failed (503)')
    expect(error.status).toBe(503)
  })

  it('throws a readable ApiError when the network fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    const error = await getHealth().catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.message).toBe('Cannot reach the API. Is the backend running?')
    expect(error.status).toBe(0)
  })
})

describe('api with a signed-in user', () => {
  const user = { id: 1, email: 'ana@example.com', created_at: '2026-12-10T10:00:00Z' }

  it('sends no Authorization header when signed out', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { status: 'ok' }))
    vi.stubGlobal('fetch', fetchMock)

    await getHealth()

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined()
  })

  it('sends the token as a Bearer Authorization header', async () => {
    useUserStore.getState().signIn('tok-123', user)
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, []))
    vi.stubGlobal('fetch', fetchMock)

    await listLinks({ limit: 20, offset: 40 })

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/links?scope=mine&limit=20&offset=40')
    expect(options.headers.Authorization).toBe('Bearer tok-123')
  })

  it('signs the user out on a 401', async () => {
    useUserStore.getState().signIn('expired', user)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(401, { detail: 'Invalid or expired token' })))

    const error = await listLinks({ limit: 20, offset: 0 }).catch((e) => e)

    expect(error.status).toBe(401)
    expect(error.message).toBe('Invalid or expired token')
    expect(useUserStore.getState().token).toBeNull()
  })

  it('keeps the user signed in on other errors', async () => {
    useUserStore.getState().signIn('tok', user)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(500, { detail: 'Internal server error' })))

    await listLinks({ limit: 20, offset: 0 }).catch(() => {})

    expect(useUserStore.getState().token).toBe('tok')
  })
})

describe('signIn', () => {
  it('POSTs the email as JSON and returns the token and user', async () => {
    const body = { access_token: 'tok', token_type: 'bearer', user: { id: 1, email: 'ana@example.com' } }
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(201, body))
    vi.stubGlobal('fetch', fetchMock)

    await expect(signIn('ana@example.com')).resolves.toEqual(body)

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/session')
    expect(options.method).toBe('POST')
    expect(options.headers['Content-Type']).toBe('application/json')
    expect(JSON.parse(options.body)).toEqual({ email: 'ana@example.com' })
  })

  it('turns a 422 into the first field message', async () => {
    const body = {
      detail: 'Validation error',
      errors: [{ loc: ['body', 'email'], msg: 'Value error, Invalid email', type: 'value_error' }],
    }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(422, body)))

    const error = await signIn('nope').catch((e) => e)

    expect(error.status).toBe(422)
    expect(error.message).toBe('Invalid email')
  })
})

describe('createLink', () => {
  it('POSTs the url and title with the token and returns the link', async () => {
    useUserStore.getState().signIn('tok', { id: 1, email: 'ana@example.com' })
    const link = { id: 7, url: 'https://example.com', title: 'Ex', status: 'pending' }
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(201, link))
    vi.stubGlobal('fetch', fetchMock)

    await expect(createLink({ url: 'https://example.com', title: 'Ex' })).resolves.toEqual(link)

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/links')
    expect(options.method).toBe('POST')
    expect(options.headers.Authorization).toBe('Bearer tok')
    expect(JSON.parse(options.body)).toEqual({ url: 'https://example.com', title: 'Ex' })
  })
})

describe('updateLink and deleteLink', () => {
  it('PATCHes the changes to /links/{id}', async () => {
    const link = { id: 7, url: 'https://new.example', title: null, status: 'pending' }
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, link))
    vi.stubGlobal('fetch', fetchMock)

    await expect(updateLink(7, { url: 'https://new.example', title: '' })).resolves.toEqual(link)

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/links/7')
    expect(options.method).toBe('PATCH')
    expect(JSON.parse(options.body)).toEqual({ url: 'https://new.example', title: '' })
  })

  it('DELETEs /links/{id} and resolves to null on 204', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(deleteLink(7)).resolves.toBeNull()

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/links/7')
    expect(options.method).toBe('DELETE')
    expect(options.body).toBeUndefined()
  })
})

describe('team functions', () => {
  const team = {
    id: 3,
    name: 'Study group',
    owner_id: 1,
    created_at: '2026-12-10T10:00:00Z',
    members: [{ id: 1, email: 'ana@example.com' }],
  }

  function stub(response) {
    const fetchMock = vi.fn().mockResolvedValue(response)
    vi.stubGlobal('fetch', fetchMock)
    return fetchMock
  }

  it('listTeams GETs /teams with the token', async () => {
    useUserStore.getState().signIn('tok', { id: 1, email: 'ana@example.com' })
    const fetchMock = stub(jsonResponse(200, [team]))

    await expect(listTeams()).resolves.toEqual([team])

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/teams')
    expect(options.method).toBeUndefined()
    expect(options.headers.Authorization).toBe('Bearer tok')
  })

  it('createTeam POSTs the name', async () => {
    const fetchMock = stub(jsonResponse(201, team))

    await expect(createTeam('Study group')).resolves.toEqual(team)

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/teams')
    expect(options.method).toBe('POST')
    expect(JSON.parse(options.body)).toEqual({ name: 'Study group' })
  })

  it('renameTeam PATCHes the name to /teams/{id}', async () => {
    const fetchMock = stub(jsonResponse(200, { ...team, name: 'Readers' }))

    await expect(renameTeam(3, 'Readers')).resolves.toMatchObject({ name: 'Readers' })

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/teams/3')
    expect(options.method).toBe('PATCH')
    expect(JSON.parse(options.body)).toEqual({ name: 'Readers' })
  })

  it('deleteTeam DELETEs /teams/{id} and resolves to null', async () => {
    const fetchMock = stub(new Response(null, { status: 204 }))

    await expect(deleteTeam(3)).resolves.toBeNull()

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/teams/3')
    expect(options.method).toBe('DELETE')
  })

  it('addTeamMember POSTs the email to /teams/{id}/members', async () => {
    const member = { id: 2, email: 'bob@example.com' }
    const fetchMock = stub(jsonResponse(201, member))

    await expect(addTeamMember(3, 'bob@example.com')).resolves.toEqual(member)

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/teams/3/members')
    expect(options.method).toBe('POST')
    expect(JSON.parse(options.body)).toEqual({ email: 'bob@example.com' })
  })

  it('addTeamMember turns a 409 into its detail', async () => {
    stub(jsonResponse(409, { detail: 'Already a member' }))

    const error = await addTeamMember(3, 'bob@example.com').catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(409)
    expect(error.message).toBe('Already a member')
  })

  it('removeTeamMember DELETEs /teams/{id}/members/{userId}', async () => {
    const fetchMock = stub(new Response(null, { status: 204 }))

    await expect(removeTeamMember(3, 2)).resolves.toBeNull()

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/teams/3/members/2')
    expect(options.method).toBe('DELETE')
  })
})

describe('listLinks scopes', () => {
  function stub() {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, []))
    vi.stubGlobal('fetch', fetchMock)
    return fetchMock
  }

  it('defaults to scope=mine', async () => {
    const fetchMock = stub()
    await listLinks({ limit: 20, offset: 0 })
    expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/api/links?scope=mine&limit=20&offset=0')
  })

  it('asks for links shared with me', async () => {
    const fetchMock = stub()
    await listLinks({ scope: 'shared', limit: 20, offset: 40 })
    expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/api/links?scope=shared&limit=20&offset=40')
  })

  it('asks for a team\'s links with team_id', async () => {
    const fetchMock = stub()
    await listLinks({ scope: 'team', teamId: 3, limit: 20, offset: 0 })
    expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/api/links?scope=team&team_id=3&limit=20&offset=0')
  })
})

describe('share functions', () => {
  const share = {
    id: 11,
    link_id: 7,
    permission: 'view',
    created_at: '2026-12-10T10:00:00Z',
    user: { id: 2, email: 'bob@example.com' },
    team: null,
  }

  function stub(response) {
    const fetchMock = vi.fn().mockResolvedValue(response)
    vi.stubGlobal('fetch', fetchMock)
    return fetchMock
  }

  it('listShares GETs /links/{id}/shares', async () => {
    const fetchMock = stub(jsonResponse(200, [share]))

    await expect(listShares(7)).resolves.toEqual([share])
    expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/api/links/7/shares')
  })

  it('createShare POSTs an email and a permission', async () => {
    const fetchMock = stub(jsonResponse(201, share))

    await expect(createShare(7, { email: 'bob@example.com', permission: 'view' })).resolves.toEqual(share)
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/links/7/shares')
    expect(options.method).toBe('POST')
    expect(JSON.parse(options.body)).toEqual({ email: 'bob@example.com', permission: 'view' })
  })

  it('createShare POSTs a team_id and a permission', async () => {
    const fetchMock = stub(jsonResponse(201, { ...share, user: null, team: { id: 3, name: 'Team' } }))

    await createShare(7, { teamId: 3, permission: 'edit' })
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ team_id: 3, permission: 'edit' })
  })

  it('updateShare PATCHes the permission', async () => {
    const fetchMock = stub(jsonResponse(200, { ...share, permission: 'edit' }))

    await expect(updateShare(7, 11, 'edit')).resolves.toMatchObject({ permission: 'edit' })
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/links/7/shares/11')
    expect(options.method).toBe('PATCH')
    expect(JSON.parse(options.body)).toEqual({ permission: 'edit' })
  })

  it('deleteShare DELETEs the share and resolves to null', async () => {
    const fetchMock = stub(new Response(null, { status: 204 }))

    await expect(deleteShare(7, 11)).resolves.toBeNull()
    expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/api/links/7/shares/11')
    expect(fetchMock.mock.calls[0][1].method).toBe('DELETE')
  })
})

describe('identical GETs in flight share one request', () => {
  it('sends one request for two identical concurrent GETs, and both get the result', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => jsonResponse(200, []))
    vi.stubGlobal('fetch', fetchMock)

    const [a, b] = await Promise.all([listTeams(), listTeams()])

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(a).toEqual([])
    expect(b).toEqual([])
  })

  it('sends a new request once the first one has finished', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => jsonResponse(200, []))
    vi.stubGlobal('fetch', fetchMock)

    await listTeams()
    await listTeams()

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('shares a failure too, and retries afterwards', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(500, { detail: 'Boom' }))
      .mockResolvedValueOnce(jsonResponse(200, []))
    vi.stubGlobal('fetch', fetchMock)

    const results = await Promise.allSettled([listTeams(), listTeams()])
    expect(results.map((r) => r.status)).toEqual(['rejected', 'rejected'])

    await expect(listTeams()).resolves.toEqual([])
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('does not share different paths, different users or writes', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => jsonResponse(200, {}))
    vi.stubGlobal('fetch', fetchMock)

    useUserStore.getState().signIn('tok-ana', { id: 1, email: 'ana@example.com' })
    const first = listTeams()
    const other = listShares(7)
    const posts = [createTeam('A'), createTeam('A')]
    useUserStore.getState().signIn('tok-bob', { id: 2, email: 'bob@example.com' })
    const asBob = listTeams()
    await Promise.all([first, other, asBob, ...posts])

    expect(fetchMock).toHaveBeenCalledTimes(5)
  })
})
