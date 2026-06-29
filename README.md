# Edge-to-Cloud Service Placement Simulator (ECSP-Sim)
This project simulates a multitier edge-to-cloud infrastructure and provides multiple solvers for the placement of computationally intensive services (e.g., AR/VR) in edge-to-cloud systems. The simulator adopts a client-server architecture, in which the client-side entity transmits infrastructure and service characteristics, encoded in JSON format, to the server. On the server side, service placement is executed according to the configuration and algorithm specified by the client. The server then returns the results.

### Prerequisites
To run the simulator, you need to install certain dependencies. This repository includes implementations of heuristics, metaheuristics, hyper-metaheuristics, and an NCO-based approach. There are two folders: one designed to run on the server-side and the other on the client-side. To execute the server-side simulator, install Node.js on the server machine (preferably Ubuntu), navigate to the project directory, and install the following dependencies.

```bash
npm init --yes
npm install express
npm install ip
npm install perf_hooks
npm install csv-writer
```
To run the client-side simulator, make sure you have Node.js installed on your client machine (preferably on Ubuntu). Then, navigate to the project directory and proceed to install the necessary dependencies.

```bash
npm init --yes
npm install axios
npm install fs
```

After installing the dependencies on both server-side and client-side, `./node_modules`, `package.json`, and `package-lock.json` will be added in the directory.

### Usage
To use the simulator, first, its configurations must be set. In the client-side directory, you'll find a `configuration.json` file. In this file, you can determine which algorithm you want to use for service placement; the `algo` property is used for this purpose. Additionally, the scale of systems is determined via the `scale` property. If you want to create a new scale, the infrastructure properties are set in the `useCase` property. The configuration file also allows you to configure the algorithm settings and set the IP and Port of the server. Additional details about the configuration file can be found at the beginning of the configuration file.

After setting the configuration file, you can run the client-side simulator by executing the following command:

```bash
node platform-simulator.js
```

Make sure that the server-side simulator is run before the client-side simulator. The server-side simulator is executed using the following command:

```bash
node main-execution.js
```
### Dockerize the simulator
To dockerize the simulator, create a Dockerfile in each directory (both in the server-side and client-side) with the following contents:

Server-side Dockerfile:
```bash
FROM node:15
WORKDIR /app
COPY . .
RUN npm install
EXPOSE 3000
CMD [ "node", "main-execution.js" ]
```


Client-side Dockerfile:
```bash
FROM node:15
WORKDIR /app
COPY . .
RUN npm install
EXPOSE 3000
CMD [ "node", "platform-simulator.js" ]
```

Run the following commands to create Docker images and upload them to your DockerHub account for both the client and server-side simulators:
```bash
sudo docker build . --tag [image-name]:[tag-name]
sudo docker tag [image-name]:[tag-name] [your dockerhub username]/[image-name]:[tag-name]
sudo docker login --username [your dockerhub username] --password [your dockerhub password]
```

You can use the following commands to push the Docker image and run the simulator image in the container:
```bash
sudo docker push [your dockerhub username]/[image-name]:[tag-name]
sudo docker run --publish [port]:[port] --name [image-name] --rm [your dockerhub username]/[image-name]:[tag-name]
```

Use the following command to stop the running Docker container:
```bash
sudo docker stop [image-name]
```
### Running the simulator using Minikube
To run the server-side simulator using Minikube, first install Minikube. Instructions for installing Minikube can be found [here](https://minikube.sigs.k8s.io/docs/start/). In the server-side directory, you'll find two YAML files. These files are utilised to specify the deployment and service configurations for the pod(s). Please note that if you intend to run your Dockerized simulator from your Docker Hub, you should replace the image address of the simulator in the YAML file.

Start Minikube using `minikube start` and use the following commands to deploy the pod and its service.

```bash
kubectl create -f server-side-dep.yaml
kubectl create -f server-side-dep-ser.yaml
```

By using `minikube service list`, you can observe the IP and Port of the pod running the server-side simulator. Utilise this IP and Port on the client-side configuration file.

# User Interface Version
The graphical (UI-based) version of the simulator provides a user-friendly interface for configuring scenarios, running simulations, and obtaining results without requiring manual editing of configuration files. To run the UI-based simulator, clone the repository and navigate to the `ECSP-Sim_UI` directory. Ensure that Node.js is installed, then install the required dependencies. Then, start the controller `node client/controller.js`. After starting the controller, open your browser and go to `http://localhost:3000`. 

The figures below show a screenshot of the simulator. In this example, the configuration of the Genetic Algorithm (GA) is defined. The user interface allows you to monitor the system status and access comprehensive results in a clear and structured manner.
<p align="center">
  <img src="ECSP-Sim-UI/docs/1.png" width="900"/>
</p>
<p align="center">
  <img src="ECSP-Sim-UI/docs/2.png" width="900"/>
</p>

Note: The UI-based version of the simulator can also be containerised and deployed using Docker and Kubernetes for experiments. After building and running the Docker container, the application can be deployed on a Kubernetes cluster and accessed through the exposed service endpoint.
