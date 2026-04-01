import mongoose from 'mongoose';

const DEFAULT_MONGODB_URI = 'mongodb://127.0.0.1:27017/todo-workshop';

export async function connectToDatabase(uri = process.env.MONGODB_URI ?? DEFAULT_MONGODB_URI) {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  // 워크숍에서는 연결 문자열이 없을 때도 바로 실행할 수 있도록 기본 로컬 주소를 제공합니다.
  return mongoose.connect(uri);
}
