import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import CarCard from "../components/CarCard";
import { deleteCar, getCars } from "../services/carService";
import { useCarUiStore } from "../store/useCarUiStore";
import { useAuthStore } from "../store/useAuthStore";
import { queryKeys } from "../queries/queryKeys";

export default function CarsPage() {
  const queryClient = useQueryClient();

  const {
    data: cars = [],
    isPending,
    isError,
    error,
  } = useQuery({
    queryKey: queryKeys.cars,
    queryFn: ({ signal }) => getCars(signal),
  });

  const user = useAuthStore((state) => state.user);

  const searchTerm = useCarUiStore((state) => state.searchTerm);
  const setSearchTerm = useCarUiStore((state) => state.setSearchTerm);
  const showFavoritesOnly = useCarUiStore((state) => state.showFavoritesOnly);
  const setShowFavoritesOnly = useCarUiStore(
    (state) => state.setShowFavoritesOnly,
  );
  const favoriteCarIdsByUser = useCarUiStore(
    (state) => state.favoriteCarIdsByUser,
  );
  const removeFavorite = useCarUiStore((state) => state.removeFavorite);

  const favoriteCarIds = user ? (favoriteCarIdsByUser[user.id] ?? []) : [];

  const deleteMutation = useMutation({
    mutationFn: deleteCar,
    onSuccess: (_data, deletedCarId) => {
      if (user) {
        removeFavorite(user.id, deletedCarId);
      }
      queryClient.invalidateQueries({
        queryKey: queryKeys.cars,
      });
    },
  });

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const visibleCars = cars.filter((car) => {
    const matchesSearch =
      car.brand.toLowerCase().includes(normalizedSearch) ||
      car.model.toLowerCase().includes(normalizedSearch);
    const matchesFavorite = !showFavoritesOnly || favoriteCarIds.includes(car.id);
    return matchesSearch && matchesFavorite;
  });

  function handleDelete(id: string) {
    const confirmed = window.confirm(
      "Czy na pewno chcesz usunąć ten samochód?",
    );
    if (!confirmed) {
      return;
    }
    deleteMutation.mutate(id);
  }

  if (isPending) {
    return (
      <div className="container py-4">
        <p className="alert alert-info">Ładowanie samochodów...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <section className="container py-4">
        <h1 className="mb-3">Samochody</h1>
        <p className="alert alert-danger">{error.message}</p>
      </section>
    );
  }

  return (
    <section className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="mb-0">Samochody</h1>
          <p className="text-muted mb-0">Wyświetlono: {visibleCars.length} z {cars.length}</p>
        </div>
        <Link to="/cars/new" className="btn btn-primary">
          + Dodaj samochód
        </Link>
      </div>

      {deleteMutation.isError && (
        <p className="alert alert-danger">{deleteMutation.error.message}</p>
      )}

      <div className="card p-3 mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-md-8">
            <input
              type="search"
              className="form-control"
              placeholder="Szukaj po marce lub modelu..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>
          <div className="col-md-4">
            <div className="form-check">
              <input
                className="form-check-input"
                type="checkbox"
                id="favoriteFilter"
                checked={showFavoritesOnly}
                onChange={(event) => setShowFavoritesOnly(event.target.checked)}
              />
              <label className="form-check-label" htmlFor="favoriteFilter">
                Tylko ulubione
              </label>
            </div>
          </div>
        </div>
      </div>

      {visibleCars.length === 0 ? (
        <p className="alert alert-secondary">Brak samochodów spełniających kryteria.</p>
      ) : (
        <div className="row g-4">
          {visibleCars.map((car) => (
            <div className="col-md-6 col-lg-4" key={car.id}>
              <CarCard car={car} onDelete={handleDelete} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
