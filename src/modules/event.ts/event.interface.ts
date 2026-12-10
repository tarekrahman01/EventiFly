export interface IEvent {
  user_id: ""
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
}

export interface IEventPayload extends IEvent {
  organizer_id: number;
  available_seats: number;
}
