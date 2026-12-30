# KernelScope

[Open KernelScope](https://kernelscope-lab.vercel.app/) · [Explore the A100 study](https://kernelscope-lab.vercel.app/#a100) · [Try a sample CSV](examples/timing-template.csv)

Compare GPU kernel timings and see where latency predictions miss. KernelScope runs in the browser. Bring a CSV from a benchmark, paste a table, or explore the included A100 experiment without a GPU.

![Model lab showing five measured A100 grid sizes, three forecasts and the error at grid 424](docs/replay.jpg)

## Try the measured study

Open **A100 model replay** in the sidebar or append `/#a100` to the site address. Pick **2 blocks / SM**, select grid **424**, and switch between **Predictions** and **Signed errors**. The measured median is 304.2304 µs. Completion rank predicts 303.8454 µs, an underestimate of 0.3850 µs.

Switch to **3 blocks / SM**. All three predictions agree by design because the two corrections apply only at the lower residency limit.

## The research question

When a grid has more blocks than the GPU can keep resident, the last blocks must wait for slots. Can the order in which previous blocks finish help predict the total latency?

In this experiment, an NVIDIA A100 PCIe 40 GB has 108 streaming multiprocessors (SMs). With two blocks per SM, the first 216 blocks can fit. For a grid of 424, another 208 blocks must start. The rank model uses the 208th initial completion in a separate calibration trace as a proxy for when the last slot becomes available.

The study used a fixed-stride read loop with 192 iterations and 256 threads per block. Reserving 64 or 48 KiB of shared memory per block limited residency to two or three blocks per SM. Calibration used 16 rounds at grids 332 and 432. Forecasts were fixed before testing at grids 378, 418, 424, 428 and 430. Each test point is the median of 32 uninstrumented rounds, each averaging five launches.

| Forecast | What it uses | MAE at 2 blocks/SM | MAE at 3 blocks/SM |
| --- | --- | ---: | ---: |
| Linear | Latency at the two endpoint grids | 2.47521 µs | 0.21791 µs |
| Quadratic | Change in the latency gap between residency limits | 1.13402 µs | 0.21791 µs |
| Completion rank | Additional block completion times from calibration | 0.44447 µs | 0.21791 µs |

Completion rank reduced mean absolute prediction error by **60.8%** relative to quadratic at two blocks per SM. The measured kernel ran unchanged. Four of the five grids sit near the upper endpoint, and the rank model needs extra calibration data. Whether that cost is justified on another kernel or GPU remains an open question.

The [replay CSV](examples/a100-replay.csv) contains ten measured medians and the frozen predictions. KernelScope recomputes the scores from these aggregates. The package omits individual launches, hardware identifiers and raw traces.

## Compare your own runs

1. Select **New project** and import the [example CSV](examples/timing-template.csv) or paste your own rows. Confirm the column mapping and units.
2. In **Overview**, pick one GPU, kernel and baseline. Switch from **Latency** to **Speedup** to find where one implementation overtakes another.
3. In **Runs**, inspect repeated samples and variation. In **Model lab**, compare forecasts on the sizes they have in common.
4. Use **Export → Project samples (.csv)** to back up a project or move it to another browser or domain. Import that file as a new project.

![Synthetic GEMM tile sweep comparing three implementations by input size](docs/gemm.jpg)

The **GEMM tile sweep** and **Attention sweep** use synthetic timings to demonstrate the interface. The A100 replay uses measured data.

### Input format

Use one row per observation. CSV, tab-separated and semicolon-separated tables are supported.

```csv
gpu,kernel,variant,size,latency_us,pred_linear_us,pred_curve_us
Demo GPU,Matmul,Tiled,128,19.8,20.0,19.2
Demo GPU,Matmul,Tiled,256,30.4,32.0,30.0
Demo GPU,Matmul,Tiled,384,48.1,44.0,47.7
```

- Measurements must be positive. Use `ns`, `us`, `ms` or `s` as suffixes. KernelScope converts times to µs.
- Repeated rows with the same GPU, kernel, variant and size form one run. Give each model a single consistent forecast per run. Keep any other varying dimensions in the variant label or additional grouping columns.
- Use `predicted_us` for a single forecast or `pred_<name>_us` for up to 12 named forecasts. Projects accept up to 20,000 samples and 3 MB per import.
- Speedup is the baseline median divided by the variant median for a matching device, kernel and size. Missing matches stay blank.
- Signed error is prediction minus median. MAE averages absolute errors. MAPE averages absolute errors divided by the measured medians, expressed as percentages. Each eligible size has equal weight.
- **Leave one size out** interpolates between the nearest smaller and larger measurements of the same variant. It skips both endpoints. This is a diagnostic for interpolation and requires at least three distinct sizes.

## Run locally

From the repository root, start a static server with Python 3.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory public
```

Open [the workspace](http://127.0.0.1:8080/) or [the A100 replay](http://127.0.0.1:8080/#a100). The app uses plain HTML, CSS and JavaScript. There are no package dependencies, remote fonts or analytics.

Run the regression tests with Node.js 20 or newer.

```sh
node --test
```

## Deployment and storage

Import this repository into Vercel from the repository root. The [deployment configuration](vercel.json) runs the tests and publishes only `public/`. No API keys or environment variables are required. To verify a deployment, open `/#a100` and check that the two-block completion rank MAE is **0.44447 µs**.

KernelScope analyzes measurements collected outside the app. Imported projects stay in local browser storage for the current origin. Sharing a URL shares the built-in examples. Export your samples before clearing site data, switching hosts, or closing a session when storage is unavailable.
