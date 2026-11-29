import { Catch, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import { MulterError } from 'multer';

@Catch(MulterError)
export class MulterExceptionFilter implements ExceptionFilter<MulterError> {
  catch(exception: MulterError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse();

    if (exception.code === 'LIMIT_FILE_SIZE') {
      return response.status(413).json({
        message: 'Dung lượng tệp tin vượt quá giới hạn cho phép',
        error: 'Payload Too Large',
        statusCode: 413,
      });
    }

    return response.status(400).json({
      message: 'Tệp tin tải lên không hợp lệ',
      error: 'Bad Request',
      statusCode: 400,
    });
  }
}
