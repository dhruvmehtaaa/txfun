import {
  FixtureSnapshot,
  ScoresStatValidation,
} from './types/txline'

const TXLINE_API_URL = 'https://txline-dev.txodds.com/api'

interface TxlineClientDeps {
  jwt: string
  apiToken: string
}

export function createTxlineClient(deps: TxlineClientDeps) {
  const { jwt, apiToken } = deps

  const headers = {
    Authorization: `Bearer ${jwt}`,
    'X-Api-Token': apiToken,
  }

  async function fetchFixtureSnapshot(
    fixtureId: number
  ): Promise<FixtureSnapshot> {
    const response = await fetch(
      `${TXLINE_API_URL}/scores/snapshot/${fixtureId}`,
      { headers }
    )

    if (!response.ok) {
      throw new Error(
        `Failed to fetch fixture snapshot: ${response.status}`
      )
    }

    return response.json()
  }

  async function fetchStatValidation(
    fixtureId: number,
    seq: number,
    statKey: number = 1,
    statKey2: number = 2
  ): Promise<ScoresStatValidation> {
    const response = await fetch(
      `${TXLINE_API_URL}/scores/stat-validation?fixtureId=${fixtureId}&seq=${seq}&statKey=${statKey}&statKey2=${statKey2}`,
      { headers }
    )

    if (!response.ok) {
      throw new Error(
        `Failed to fetch stat validation: ${response.status}`
      )
    }

    return response.json()
  }

  return {
    fetchFixtureSnapshot,
    fetchStatValidation,
  }
}