import TodoVO from '@/model/data/vos/TodoVO';
import { Wire, WireCommand } from 'wire-ts';
import DataKeys from '@/constants/DataKeys';

class TodoDeleteCommand extends WireCommand<void> {
  private readonly _todoId: string;
  constructor(todoId: string) {
    super();
    this._todoId = todoId;
  }

  async execute() {
    const todoWD = Wire.data<TodoVO>(this._todoId);
    const isTodoCompleted = todoWD.value!.completed;
    console.log(`> TodoDeleteCommand -> execute: id = ${this._todoId}`);

    todoWD
      .remove()
      .then(() => {
        const listOfTodoIds: Array<string> = Wire.data<string[]>(DataKeys.LIST_OF_IDS).value!;
        const listOfVisibleTodoIds: Array<string> = Wire.data<string[]>(DataKeys.LIST_OF_IDS_VISIBLE).value!;

        const indexOfTodo = listOfTodoIds.indexOf(this._todoId);
        const indexOfTodoVisible = listOfVisibleTodoIds.indexOf(this._todoId);

        console.log(`> TodoDeleteCommand -> todo removed:`, { indexOfTodoVisible, indexOfTodo });

        if (indexOfTodoVisible > -1) {
          listOfVisibleTodoIds.splice(indexOfTodoVisible, 1);
          console.log(`> \t\t:`, { listOfVisibleTodoIds });
          Wire.data<string[]>(DataKeys.LIST_OF_IDS_VISIBLE, listOfVisibleTodoIds);
        }

        listOfTodoIds.splice(indexOfTodo, 1);
        Wire.data<string[]>(DataKeys.LIST_OF_IDS, listOfTodoIds);
      })
      .then(() => {
        const currentUncompleted = Wire.data<number>(DataKeys.NOT_COMPLETED_COUNT).value!;
        const numberOfCompleted = currentUncompleted + (isTodoCompleted ? 0 : -1);
        console.log(`> TodoDeleteCommand -> currentUncompleted:`, { currentUncompleted, numberOfCompleted });
        Wire.data<number>(DataKeys.NOT_COMPLETED_COUNT, numberOfCompleted);
      });
  }
}

export default TodoDeleteCommand;
