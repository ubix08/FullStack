import { describe, it, expect } from 'vitest'
import { AppError, Errors, isAppError } from './index'

describe('AppError', () => {
  it('creates an error with message, statusCode, and code', () => {
    const err = new AppError('Not found', 404, 'NOT_FOUND')
    expect(err.message).toBe('Not found')
    expect(err.statusCode).toBe(404)
    expect(err.code).toBe('NOT_FOUND')
    expect(err.name).toBe('AppError')
  })

  it('defaults to 500 INTERNAL_ERROR', () => {
    const err = new AppError('Something broke')
    expect(err.statusCode).toBe(500)
    expect(err.code).toBe('INTERNAL_ERROR')
  })

  it('serializes to JSON correctly', () => {
    const err = new AppError('Unauthorized', 401, 'UNAUTHORIZED')
    expect(err.toJSON()).toEqual({ error: 'Unauthorized', code: 'UNAUTHORIZED' })
  })

  it('is an instance of Error', () => {
    const err = new AppError('test')
    expect(err).toBeInstanceOf(Error)
    expect(err).toBeInstanceOf(AppError)
  })
})

describe('Errors factories', () => {
  it('creates unauthorized error', () => {
    const err = Errors.unauthorized()
    expect(err.statusCode).toBe(401)
    expect(err.code).toBe('UNAUTHORIZED')
  })

  it('creates not found error with default resource', () => {
    const err = Errors.notFound()
    expect(err.statusCode).toBe(404)
    expect(err.message).toContain('not found')
  })

  it('creates not found error with custom resource', () => {
    const err = Errors.notFound('User')
    expect(err.message).toBe('User not found')
  })

  it('creates conflict error', () => {
    expect(Errors.conflict().statusCode).toBe(409)
  })

  it('creates bad request error', () => {
    const err = Errors.badRequest('Invalid input')
    expect(err.statusCode).toBe(400)
    expect(err.message).toBe('Invalid input')
  })
})

describe('isAppError', () => {
  it('returns true for AppError instances', () => {
    expect(isAppError(new AppError('test'))).toBe(true)
  })

  it('returns false for plain Error', () => {
    expect(isAppError(new Error('test'))).toBe(false)
  })

  it('returns false for null/undefined', () => {
    expect(isAppError(null)).toBe(false)
    expect(isAppError(undefined)).toBe(false)
  })
})
