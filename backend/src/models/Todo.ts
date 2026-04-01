import { InferSchemaType, Schema, model, models } from 'mongoose';

const todoSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    completed: {
      type: Boolean,
      required: true,
      default: false,
    },
  },
  {
    versionKey: false,
  },
);

export type TodoDocument = InferSchemaType<typeof todoSchema>;

export const TodoModel = models.Todo || model<TodoDocument>('Todo', todoSchema);
