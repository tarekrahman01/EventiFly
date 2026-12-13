import type { Response } from "express";

type TError = {
  field: string;
  message: string;
};

type TResponse<T> = {
  statusCode: number;
  success: boolean;
  message: string;
  data?: T | undefined;
  errors?: TError[] | undefined;
};

const sendResponse = <T>(res: Response, responseData: TResponse<T>): void => {
  res.status(responseData.statusCode).json({
    success: responseData.success,
    message: responseData.message,
    ...(responseData.data !== undefined && {
      data: responseData.data,
    }),
    ...(responseData.errors !== undefined && {
      errors: responseData.errors,
    }),
  });
};

export default sendResponse;




