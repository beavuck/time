// src/middlewares/errorHandler.ts

import express from 'express'
import {logger} from '../config/logger'
import {BeavuckTimeClientError} from '../errors/beavuckTimeClientError'
import {BeavuckTimeServerError} from '../errors/beavuckTimeServerError'
import {StatusCodes} from 'http-status-codes'
import {ValidateError} from '@tsoa/runtime'
import {BeavuckTimeError} from '../errors/base/beavuckTimeError'
import {ErrorResponse} from '../errors/errorResponse'
import {sanitizeForLog} from '../utils/stringUtil'

export const errorHandler = (err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err instanceof ValidateError) {
    const logMsg = `Validation error on ${req.path}: ${JSON.stringify(err.fields)}`
    const resStatus = StatusCodes.UNPROCESSABLE_ENTITY
    const resMsgObj = {message: 'Validation Error', details: err.fields}
    handleOtherError(res, logMsg, resStatus, resMsgObj)
  } else if (err instanceof BeavuckTimeClientError) {
    handleBeavuckClientError(res, err)
  } else if (err instanceof BeavuckTimeServerError || err instanceof Error) {
    handleBeavuckServerError(res, BeavuckTimeServerError.fromError(err))
  } else if (err) {
    handleOtherError(res)
  } else {
    next()
  }
}

function sendErrorResponse(res: express.Response, err: BeavuckTimeError) {
  res.status(err.code).json({message: err.message})
}

function handleBeavuckClientError(res: express.Response, err: BeavuckTimeClientError) {
  logger.warn(err)
  sendErrorResponse(res, err)
}

function handleBeavuckServerError(res: express.Response, err: BeavuckTimeServerError) {
  logger.error(err)
  res.status(err.code).json({message: BeavuckTimeServerError.baseMessage})
}

function handleOtherError(
  res: express.Response,
  logMsg: string = `Unknown error`,
  resStatus: StatusCodes = StatusCodes.INTERNAL_SERVER_ERROR,
  resMsg: ErrorResponse = new ErrorResponse(),
) {
  if (resStatus === StatusCodes.INTERNAL_SERVER_ERROR) {
    handleBeavuckServerError(res, new BeavuckTimeServerError(logMsg))
  } else {
    logger.error(`${sanitizeForLog(logMsg)}: ${JSON.stringify(resMsg)}`)
    res.status(resStatus).json(resMsg)
  }
}
