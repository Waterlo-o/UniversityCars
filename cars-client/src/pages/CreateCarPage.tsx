import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useNavigate, Link } from "react-router";
import type { CarFormValues } from "../models/CarFormValues";
import { createCar, getFeatures } from "../services/carService";
import { queryKeys } from "../queries/queryKeys";

export default function CreateCarPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CarFormValues>({
    defaultValues: {
      brand: "",
      model: "",
      doorsNumber: 5,
      luggageCapacity: 400,
      engineCapacity: 1600,
      fuelType: 0,
      productionDate: "",
      averageFuelConsumption: 6.5,
      bodyType: 0,
      featureIds: [],
    },
  });

  const { data: features = [], isPending: featuresPending } = useQuery({
    queryKey: queryKeys.features,
    queryFn: ({ signal }) => getFeatures(signal),
  });

  const createMutation = useMutation({
    mutationFn: createCar,
    onSuccess: (createdCar) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.carsAll,
      });
      navigate(`/cars/${createdCar.id}`);
    },
  });

  function onSubmit(values: CarFormValues) {
    createMutation.mutate(values);
  }

  return (
    <section className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="mb-0">Dodaj samochód</h1>
        <Link to="/cars" className="btn btn-secondary">
          Wróć do listy
        </Link>
      </div>

      {createMutation.isError && (
        <p className="alert alert-danger">{createMutation.error.message}</p>
      )}

      <form className="card p-4 shadow-sm" onSubmit={handleSubmit(onSubmit)}>
        <div className="mb-3">
          <label className="form-label">Marka</label>
          <input
            className="form-control"
            {...register("brand", {
              required: "Marka jest wymagana",
              minLength: {
                value: 2,
                message: "Marka musi mieć co najmniej 2 znaki",
              },
            })}
          />
          {errors.brand && (
            <p className="text-danger mt-1">{errors.brand.message}</p>
          )}
        </div>

        <div className="mb-3">
          <label className="form-label">Model</label>
          <input
            className="form-control"
            {...register("model", {
              required: "Model jest wymagany",
            })}
          />
          {errors.model && (
            <p className="text-danger mt-1">{errors.model.message}</p>
          )}
        </div>

        <div className="mb-3">
          <label className="form-label">Liczba drzwi</label>
          <input
            className="form-control"
            type="number"
            {...register("doorsNumber", {
              valueAsNumber: true,
              required: "Podaj liczbę drzwi",
              min: {
                value: 2,
                message: "Minimum 2 drzwi",
              },
              max: {
                value: 5,
                message: "Maksimum 5 drzwi",
              },
            })}
          />
          {errors.doorsNumber && (
            <p className="text-danger mt-1">{errors.doorsNumber.message}</p>
          )}
        </div>

        <div className="mb-3">
          <label className="form-label">Pojemność bagażnika [l]</label>
          <input
            className="form-control"
            type="number"
            {...register("luggageCapacity", {
              valueAsNumber: true,
              required: "Podaj pojemność bagażnika",
              min: {
                value: 0,
                message: "Wartość nie może być ujemna",
              },
            })}
          />
          {errors.luggageCapacity && (
            <p className="text-danger mt-1">{errors.luggageCapacity.message}</p>
          )}
        </div>

        <div className="mb-3">
          <label className="form-label">Pojemność silnika [cm³]</label>
          <input
            className="form-control"
            type="number"
            {...register("engineCapacity", {
              valueAsNumber: true,
              required: "Podaj pojemność silnika",
              min: {
                value: 1,
                message: "Wartość musi być dodatnia",
              },
            })}
          />
          {errors.engineCapacity && (
            <p className="text-danger mt-1">{errors.engineCapacity.message}</p>
          )}
        </div>

        <div className="mb-3">
          <label className="form-label">Rodzaj paliwa</label>
          <select
            className="form-select"
            {...register("fuelType", {
              valueAsNumber: true,
            })}
          >
            <option value="0">Petrol</option>
            <option value="1">Diesel</option>
            <option value="2">Hybrid</option>
            <option value="3">Electric</option>
            <option value="4">LPG</option>
          </select>
        </div>

        <div className="mb-3">
          <label className="form-label">Data produkcji</label>
          <input
            className="form-control"
            type="date"
            {...register("productionDate", {
              required: "Podaj datę produkcji",
            })}
          />
          {errors.productionDate && (
            <p className="text-danger mt-1">{errors.productionDate.message}</p>
          )}
        </div>

        <div className="mb-3">
          <label className="form-label">Średnie spalanie [l/100 km]</label>
          <input
            className="form-control"
            type="number"
            step="0.1"
            {...register("averageFuelConsumption", {
              valueAsNumber: true,
              required: "Podaj średnie spalanie",
              min: {
                value: 0.1,
                message: "Wartość musi być dodatnia",
              },
            })}
          />
          {errors.averageFuelConsumption && (
            <p className="text-danger mt-1">{errors.averageFuelConsumption.message}</p>
          )}
        </div>

        <div className="mb-3">
          <label className="form-label">Typ nadwozia</label>
          <select
            className="form-select"
            {...register("bodyType", {
              valueAsNumber: true,
            })}
          >
            <option value="0">Hatchback</option>
            <option value="1">Sedan</option>
            <option value="2">Kombi</option>
            <option value="3">SUV</option>
            <option value="4">Roadster</option>
          </select>
        </div>

        <div className="mb-3">
          <label className="form-label">Wyposażenie</label>
          {featuresPending ? (
            <p className="text-muted">Ładowanie wyposażenia...</p>
          ) : (
            <div className="row">
              {features.map((feature) => (
                <div className="col-md-6" key={feature.id}>
                  <label className="form-check">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      value={feature.id}
                      {...register("featureIds")}
                    />
                    <span className="form-check-label">{feature.name}</span>
                  </label>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="d-flex gap-2">
          <button
            className="btn btn-primary"
            type="submit"
            disabled={createMutation.isPending}
          >
            {createMutation.isPending ? "Zapisywanie..." : "Dodaj samochód"}
          </button>
          <Link to="/cars" className="btn btn-secondary">
            Anuluj
          </Link>
        </div>
      </form>
    </section>
  );
}
