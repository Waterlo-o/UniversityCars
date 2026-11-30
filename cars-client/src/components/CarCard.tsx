import { Link } from 'react-router';
import type { Car } from '../models/Car';
import { FuelTypeLabels, BodyTypeLabels } from '../models/Car';
import { useCarUiStore } from '../store/useCarUiStore';
import { useAuthStore } from '../store/useAuthStore';

interface CarCardProps {
  car: Car;
  onDelete: (id: string) => void;
}

export default function CarCard({ car, onDelete }: CarCardProps) {
  const user = useAuthStore((state) => state.user);
  const favoriteCarIdsByUser = useCarUiStore(
    (state) => state.favoriteCarIdsByUser,
  );

  const favoriteCarIds = user
    ? favoriteCarIdsByUser[user.id] ?? []
    : [];

  const isFavorite = favoriteCarIds.includes(car.id);
  const toggleFavorite = useCarUiStore((state) => state.toggleFavorite);

  const isAdmin = user?.roles.includes('Admin') ?? false;

  return (
    <div className="card h-100 shadow-sm">
      <div className="card-header d-flex justify-content-between align-items-center bg-white">
        <h5 className="card-title mb-0">
          {car.brand} {car.model}
        </h5>
        <span className="badge bg-secondary">
          {BodyTypeLabels[car.bodyType] ?? 'Inny'}
        </span>
      </div>

      <div className="card-body">
        <p className="card-text mb-1"><strong>Paliwo:</strong> {FuelTypeLabels[car.fuelType] ?? car.fuelType}</p>
        <p className="card-text mb-1"><strong>Pojemność silnika:</strong> {car.engineCapacity} cm³</p>
        <p className="card-text mb-1"><strong>Liczba drzwi:</strong> {car.doorsNumber}</p>
        <p className="card-text mb-0"><strong>Średnie spalanie:</strong> {car.averageFuelConsumption} l/100km</p>
      </div>

      <div className="card-footer bg-white border-top-0 d-flex flex-wrap gap-2">
        <button
          type="button"
          className={
            isFavorite
              ? 'btn btn-warning btn-sm'
              : 'btn btn-outline-warning btn-sm'
          }
          onClick={() => {
            if (user) {
              toggleFavorite(user.id, car.id);
            }
          }}
        >
          {isFavorite ? 'Ulubiony' : 'Ulubione'}
        </button>
        <Link to={`/cars/${car.id}`} className="btn btn-outline-primary btn-sm">
          Szczegóły
        </Link>
        <Link to={`/cars/${car.id}/edit`} className="btn btn-secondary btn-sm">
          Edytuj
        </Link>
        {isAdmin && (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onDelete(car.id)}
          >
            Usuń
          </button>
        )}
      </div>
    </div>
  );
}
