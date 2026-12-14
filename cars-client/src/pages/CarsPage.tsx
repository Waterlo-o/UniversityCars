import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";
import CarCard from "../components/CarCard";
import type { CarQuery } from "../models/CarQuery";
import { deleteCar, getCars, getFeatures } from "../services/carService";
import { useCarUiStore } from "../store/useCarUiStore";
import { useAuthStore } from "../store/useAuthStore";
import { queryKeys } from "../queries/queryKeys";

function setOrDelete(params: URLSearchParams, key: string, value: string) {
  if (value) {
    params.set(key, value);
  } else {
    params.delete(key);
  }
}

export default function CarsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const parsedPage = Number(searchParams.get("pageNumber") ?? 1);
  const parsedPageSize = Number(searchParams.get("pageSize") ?? 10);

  const query: CarQuery = {
    search: searchParams.get("search") ?? "",
    fuelType: searchParams.get("fuelType") ?? "",
    bodyType: searchParams.get("bodyType") ?? "",
    featureIds: searchParams.getAll("featureIds"),
    sortBy: searchParams.get("sortBy") ?? "brand",
    sortDirection: searchParams.get("sortDirection") ?? "asc",
    pageNumber: Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1,
    pageSize:
      Number.isFinite(parsedPageSize) && parsedPageSize > 0
        ? parsedPageSize
        : 10,
  };

  const queryClient = useQueryClient();

  const {
    data,
    isPending,
    isError,
    error,
    isFetching,
    isPlaceholderData,
  } = useQuery({
    queryKey: queryKeys.cars(query),
    queryFn: ({ signal }) => getCars(query, signal),
    placeholderData: keepPreviousData,
  });

  const { data: features = [] } = useQuery({
    queryKey: queryKeys.features,
    queryFn: ({ signal }) => getFeatures(signal),
  });

  const cars = data?.items ?? [];
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  const user = useAuthStore((state) => state.user);
  const showFavoritesOnly = useCarUiStore((state) => state.showFavoritesOnly);
  const setShowFavoritesOnly = useCarUiStore(
    (state) => state.setShowFavoritesOnly,
  );
  const favoriteCarIdsByUser = useCarUiStore(
    (state) => state.favoriteCarIdsByUser,
  );
  const removeFavorite = useCarUiStore((state) => state.removeFavorite);

  const favoriteCarIds = user ? (favoriteCarIdsByUser[user.id] ?? []) : [];

  const visibleCars = showFavoritesOnly
    ? cars.filter((car) => favoriteCarIds.includes(car.id))
    : cars;

  function updateQueryParams(changes: Partial<CarQuery>) {
    const next = new URLSearchParams(searchParams);
    const updated = { ...query, ...changes };

    setOrDelete(next, "search", updated.search);
    setOrDelete(next, "fuelType", updated.fuelType);
    setOrDelete(next, "bodyType", updated.bodyType);
    setOrDelete(next, "sortBy", updated.sortBy);
    setOrDelete(next, "sortDirection", updated.sortDirection);

    next.set("pageNumber", String(updated.pageNumber));
    next.set("pageSize", String(updated.pageSize));
    next.delete("featureIds");

    for (const featureId of updated.featureIds) {
      next.append("featureIds", featureId);
    }

    setSearchParams(next);
  }

  const deleteMutation = useMutation({
    mutationFn: deleteCar,
    onSuccess: (_data, deletedCarId) => {
      if (user) {
        removeFavorite(user.id, deletedCarId);
      }
      queryClient.invalidateQueries({
        queryKey: queryKeys.carsAll,
      });
    },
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

  function toggleFeatureFilter(featureId: string) {
    const selected = query.featureIds.includes(featureId);
    const nextFeatureIds = selected
      ? query.featureIds.filter((id) => id !== featureId)
      : [...query.featureIds, featureId];

    updateQueryParams({ featureIds: nextFeatureIds, pageNumber: 1 });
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
        <h1 className="mb-0">Samochody</h1>
        <Link to="/cars/new" className="btn btn-primary">
          + Dodaj samochód
        </Link>
      </div>

      {deleteMutation.isError && (
        <p className="alert alert-danger">{deleteMutation.error.message}</p>
      )}

      <div className="card p-3 mb-3 shadow-sm">
        <div className="row g-3">
          <div className="col-md-4">
            <label htmlFor="searchFilter" className="form-label">
              Szukaj
            </label>
            <input
              id="searchFilter"
              className="form-control"
              type="search"
              placeholder="Marka lub model..."
              value={query.search}
              onChange={(event) =>
                updateQueryParams({ search: event.target.value, pageNumber: 1 })
              }
            />
          </div>

          <div className="col-md-2">
            <label htmlFor="fuelFilter" className="form-label">
              Paliwo
            </label>
            <select
              id="fuelFilter"
              className="form-select"
              value={query.fuelType}
              onChange={(event) =>
                updateQueryParams({
                  fuelType: event.target.value,
                  pageNumber: 1,
                })
              }
            >
              <option value="">Wszystkie</option>
              <option value="0">Benzyna</option>
              <option value="1">Diesel</option>
              <option value="2">Hybryda</option>
              <option value="3">Elektryczny</option>
              <option value="4">LPG</option>
            </select>
          </div>

          <div className="col-md-2">
            <label htmlFor="bodyFilter" className="form-label">
              Nadwozie
            </label>
            <select
              id="bodyFilter"
              className="form-select"
              value={query.bodyType}
              onChange={(event) =>
                updateQueryParams({
                  bodyType: event.target.value,
                  pageNumber: 1,
                })
              }
            >
              <option value="">Wszystkie</option>
              <option value="0">Hatchback</option>
              <option value="1">Sedan</option>
              <option value="2">Kombi</option>
              <option value="3">SUV</option>
              <option value="4">Roadster</option>
            </select>
          </div>

          <div className="col-md-2">
            <label htmlFor="sortBySelect" className="form-label">
              Sortuj po
            </label>
            <select
              id="sortBySelect"
              className="form-select"
              value={query.sortBy}
              onChange={(event) =>
                updateQueryParams({ sortBy: event.target.value, pageNumber: 1 })
              }
            >
              <option value="brand">Marka</option>
              <option value="model">Model</option>
              <option value="productionDate">Data produkcji</option>
              <option value="averageFuelConsumption">Spalanie</option>
            </select>
          </div>

          <div className="col-md-2">
            <label htmlFor="sortDirSelect" className="form-label">
              Kierunek
            </label>
            <select
              id="sortDirSelect"
              className="form-select"
              value={query.sortDirection}
              onChange={(event) =>
                updateQueryParams({
                  sortDirection: event.target.value,
                  pageNumber: 1,
                })
              }
            >
              <option value="asc">Rosnąco</option>
              <option value="desc">Malejąco</option>
            </select>
          </div>
        </div>

        <div className="mt-3">
          <span className="form-label d-block">Wyposażenie</span>
          <div>
            {features.map((feature) => (
              <label
                className="form-check form-check-inline"
                key={feature.id}
              >
                <input
                  className="form-check-input"
                  type="checkbox"
                  checked={query.featureIds.includes(feature.id)}
                  onChange={() => toggleFeatureFilter(feature.id)}
                />
                <span className="form-check-label">{feature.name}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="mt-3">
          <label className="form-check" htmlFor="favoriteFilter">
            <input
              id="favoriteFilter"
              className="form-check-input"
              type="checkbox"
              checked={showFavoritesOnly}
              onChange={(event) => setShowFavoritesOnly(event.target.checked)}
            />
            <span className="form-check-label">Tylko ulubione</span>
          </label>
        </div>
      </div>

      {isFetching && <p className="text-muted">Odświeżanie danych...</p>}

      <div className="d-flex justify-content-between align-items-center mb-3">
        <p className="mb-0">Wyników: {data?.totalCount ?? 0}</p>
        <div className="d-flex align-items-center gap-2">
          <label htmlFor="pageSizeSelect" className="mb-0">
            Na stronie:
          </label>
          <select
            id="pageSizeSelect"
            className="form-select"
            style={{ width: "auto" }}
            value={query.pageSize}
            onChange={(event) =>
              updateQueryParams({
                pageSize: Number(event.target.value),
                pageNumber: 1,
              })
            }
          >
            <option value="5">5</option>
            <option value="10">10</option>
            <option value="20">20</option>
          </select>
        </div>
      </div>

      {visibleCars.length === 0 ? (
        <p className="alert alert-warning">
          Brak samochodów spełniających kryteria.
        </p>
      ) : (
        <div className="row g-4">
          {visibleCars.map((car) => (
            <div className="col-md-6 col-lg-4" key={car.id}>
              <CarCard car={car} onDelete={handleDelete} />
            </div>
          ))}
        </div>
      )}

      <div className="d-flex justify-content-center align-items-center gap-3 mt-4">
        <button
          className="btn btn-outline-primary"
          type="button"
          disabled={query.pageNumber <= 1 || isPlaceholderData}
          onClick={() =>
            updateQueryParams({ pageNumber: query.pageNumber - 1 })
          }
        >
          Poprzednia
        </button>

        <span>
          Strona {data?.pageNumber ?? query.pageNumber} z {totalPages}
        </span>

        <button
          className="btn btn-outline-primary"
          type="button"
          disabled={query.pageNumber >= totalPages || isPlaceholderData}
          onClick={() =>
            updateQueryParams({ pageNumber: query.pageNumber + 1 })
          }
        >
          Następna
        </button>
      </div>
    </section>
  );
}
