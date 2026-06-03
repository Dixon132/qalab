/**
 * Property-based tests for bcrypt hash/compare round-trip (Property 2)
 *
 * Property 2: Hash bcrypt es verificable — round trip
 *   Validates: Requirements 5.3
 *
 * The test uses a cost factor of 4 for speed (tests only verify the contract,
 * not the security strength). Production code uses cost 10 (BCRYPT_SALT_ROUNDS).
 */

import * as fc from 'fast-check'
import * as bcrypt from 'bcryptjs'

/** Low cost factor for tests: still exercises the bcrypt API, just faster. */
const TEST_SALT_ROUNDS = 4

// ─────────────────────────────────────────────
//  Property 2: Hash bcrypt es verificable — round trip
// ─────────────────────────────────────────────

describe('Property 2 — Hash bcrypt es verificable — round trip (Req 5.3)', () => {
    /**
     * Arbitrary for passwords: any non-empty string up to 72 characters
     * (bcrypt silently truncates at 72 bytes; we stay within that to keep
     * the property straightforward).
     */
    const passwordArb = fc.string({ minLength: 1, maxLength: 72 })

    it('Validates: Requirements 5.3 — bcrypt.hash + bcrypt.compare round-trip returns true for the same password', async () => {
        /**
         * Property 2a (round-trip): For any arbitrary password string,
         * hashing with bcrypt and then comparing the same password returns true.
         */
        await fc.assert(
            fc.asyncProperty(passwordArb, async (password) => {
                const hash = await bcrypt.hash(password, TEST_SALT_ROUNDS)
                const result = await bcrypt.compare(password, hash)
                return result === true
            }),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 5.3 — comparing a different password against the hash returns false', async () => {
        /**
         * Property 2b (wrong password): For any two distinct arbitrary passwords,
         * hashing the first and comparing the second returns false.
         */
        await fc.assert(
            fc.asyncProperty(
                passwordArb,
                passwordArb,
                async (password, otherPassword) => {
                    // Only test when the two passwords are actually different
                    fc.pre(password !== otherPassword)
                    const hash = await bcrypt.hash(password, TEST_SALT_ROUNDS)
                    const result = await bcrypt.compare(otherPassword, hash)
                    return result === false
                }
            ),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 5.3 — hash output is always a non-empty string distinct from the original password', async () => {
        /**
         * Auxiliary property: the hash is always a non-empty string that
         * differs from the plaintext (i.e., the password is not stored in plain).
         */
        await fc.assert(
            fc.asyncProperty(passwordArb, async (password) => {
                const hash = await bcrypt.hash(password, TEST_SALT_ROUNDS)
                return typeof hash === 'string' && hash.length > 0 && hash !== password
            }),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 5.3 — two hashes of the same password are different (salt randomness)', async () => {
        /**
         * Auxiliary property: bcrypt is salted — hashing the same password twice
         * must produce two distinct hashes, yet both must verify correctly.
         */
        await fc.assert(
            fc.asyncProperty(passwordArb, async (password) => {
                const hash1 = await bcrypt.hash(password, TEST_SALT_ROUNDS)
                const hash2 = await bcrypt.hash(password, TEST_SALT_ROUNDS)
                // Hashes must be different (random salt)
                if (hash1 === hash2) return false
                // But both must still verify
                const ok1 = await bcrypt.compare(password, hash1)
                const ok2 = await bcrypt.compare(password, hash2)
                return ok1 && ok2
            }),
            { numRuns: 100 }
        )
    })
})
