import TodoVO from '@/model/data/vos/TodoVO';
import { Wire, WireCommand } from 'wire-ts';

import DataKeys from '@/constants/DataKeys';

class ClearCompletedTodosCommand extends WireCommand<void> {
  async execute() {
    const listOfTodoIds = Wire.data<string[]>(DataKeys.LIST_OF_IDS).value!;
    const listOfVisibleTodoIds = Wire.data<string[]>(DataKeys.LIST_OF_IDS_VISIBLE).value!;
    const filteredIdsList = listOfTodoIds.filter((id: string) => {
      const todoWD = Wire.data<TodoVO>(id);
      const isCompleted = todoWD.value!.completed;
      if (isCompleted) {
        todoWD.remove(true);
        const indexOfInVisible = listOfVisibleTodoIds.indexOf(id);
        if (indexOfInVisible > -1) {
          listOfVisibleTodoIds.splice(indexOfInVisible, 1);
        }
      }
      return !isCompleted;
    });
    console.log(`> ClearCompletedTodosCommand -> execute: ${filteredIdsList.length}:`, filteredIdsList);
    Wire.data<string[]>(DataKeys.LIST_OF_IDS, filteredIdsList);
    Wire.data<string[]>(DataKeys.LIST_OF_IDS_VISIBLE, listOfVisibleTodoIds);
    Wire.data<number>(DataKeys.NOT_COMPLETED_COUNT, filteredIdsList.length);
  }
}

export default ClearCompletedTodosCommand;
